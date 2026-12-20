#!/usr/bin/env python3
"""Cloud Monitoring canary gate for Cloud Run revisions (5xx rate + p95 latency)."""

import argparse
import datetime as dt
import json
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request


def get_access_token() -> str:
    gcloud_bin = shutil.which("gcloud.cmd") or shutil.which("gcloud") or "gcloud"
    return subprocess.check_output(
        [gcloud_bin, "auth", "print-access-token"], text=True
    ).strip()


def query_timeseries(project: str, token: str, params: dict) -> list:
    qs = urllib.parse.urlencode(params, doseq=True)
    url = f"https://monitoring.googleapis.com/v3/projects/{project}/timeSeries?{qs}"
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("timeSeries", [])
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        print(f"::error::Cloud Monitoring API error ({e.code}): {body}", file=sys.stderr)
        sys.exit(1)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project", required=True)
    parser.add_argument("--service", required=True)
    parser.add_argument("--revision", required=True)
    parser.add_argument("--window-seconds", type=int, default=180)
    parser.add_argument("--max-5xx-pct", type=float, default=5.0)
    parser.add_argument("--max-p95-ms", type=float, default=5000.0)
    args = parser.parse_args()

    token = get_access_token()
    now = dt.datetime.now(dt.timezone.utc)
    start = now - dt.timedelta(seconds=args.window_seconds)
    start_iso = start.strftime("%Y-%m-%dT%H:%M:%SZ")
    end_iso = now.strftime("%Y-%m-%dT%H:%M:%SZ")

    count_filter = (
        'metric.type="run.googleapis.com/request_count" '
        'AND resource.type="cloud_run_revision" '
        f'AND resource.labels.service_name="{args.service}" '
        f'AND resource.labels.revision_name="{args.revision}"'
    )
    count_series = query_timeseries(
        args.project,
        token,
        {
            "filter": count_filter,
            "interval.startTime": start_iso,
            "interval.endTime": end_iso,
            "aggregation.alignmentPeriod": f"{args.window_seconds}s",
            "aggregation.perSeriesAligner": "ALIGN_SUM",
            "aggregation.crossSeriesReducer": "REDUCE_SUM",
            "aggregation.groupByFields": "metric.label.response_code_class",
        },
    )

    total_requests = 0
    errors_5xx = 0
    for ts in count_series:
        code_class = ts.get("metric", {}).get("labels", {}).get("response_code_class", "")
        pts = ts.get("points", [])
        val = sum(int(p.get("value", {}).get("int64Value", 0)) for p in pts)
        total_requests += val
        if code_class == "5xx":
            errors_5xx += val

    err_pct = (errors_5xx / total_requests * 100.0) if total_requests > 0 else 0.0

    lat_filter = (
        'metric.type="run.googleapis.com/request_latencies" '
        'AND resource.type="cloud_run_revision" '
        f'AND resource.labels.service_name="{args.service}" '
        f'AND resource.labels.revision_name="{args.revision}"'
    )
    lat_series = query_timeseries(
        args.project,
        token,
        {
            "filter": lat_filter,
            "interval.startTime": start_iso,
            "interval.endTime": end_iso,
            "aggregation.alignmentPeriod": f"{args.window_seconds}s",
            "aggregation.perSeriesAligner": "ALIGN_PERCENTILE_95",
        },
    )

    p95_values = [
        float(p["value"]["doubleValue"])
        for ts in lat_series
        for p in ts.get("points", [])
        if "doubleValue" in p.get("value", {})
    ]
    p95_ms = max(p95_values) if p95_values else 0.0

    print(
        f"[canary-gate] revision={args.revision} window={args.window_seconds}s "
        f"total_reqs={total_requests} 5xx={errors_5xx} ({err_pct:.2f}%) "
        f"p95_latency={p95_ms:.1f}ms"
    )

    failed = False
    if total_requests > 0 and err_pct > args.max_5xx_pct:
        print(
            f"::error::5xx error rate {err_pct:.2f}% exceeded threshold {args.max_5xx_pct:.2f}%",
            file=sys.stderr,
        )
        failed = True

    if p95_ms > args.max_p95_ms:
        print(
            f"::error::p95 latency {p95_ms:.1f}ms exceeded threshold {args.max_p95_ms:.1f}ms",
            file=sys.stderr,
        )
        failed = True

    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
