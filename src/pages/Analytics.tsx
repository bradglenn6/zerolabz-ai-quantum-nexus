import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  fetchTelemetry,
  getGatewayToken,
  type TelemetryResponse,
} from '../lib/nexusClient';

export function Analytics() {
  const [data, setData] = useState<TelemetryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const loadTelemetry = useCallback(async () => {
    const token = getGatewayToken();
    if (!token) {
      setData(null);
      setError('No gateway token found. Save and verify your token in Access Control first.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetchTelemetry(token);
      setData(res);
      setError(null);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch telemetry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTelemetry();
  }, [loadTelemetry]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      void loadTelemetry();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, loadTelemetry]);

  const chartData = useMemo(() => {
    if (!data?.recentEvents) return [];
    return [...data.recentEvents].reverse().map((ev, idx) => ({
      id: idx + 1,
      time: new Date(ev.timestamp).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      sentinelUs: ev.sentinelLatencyUs,
      inferenceMs: ev.inferenceLatencyMs,
      promptTokens: ev.promptTokens,
      completionTokens: ev.completionTokens,
      status: ev.blocked
        ? 'BLOCKED'
        : (ev.redactedTypes?.length ?? 0) > 0
        ? 'REDACTED'
        : 'ALLOWED',
    }));
  }, [data]);

  const redactionStats = useMemo(() => {
    const events = data?.recentEvents ?? [];
    const scrubbedEvents = events.filter((e) => (e.redactedTypes?.length ?? 0) > 0);
    const uniqueTypes = Array.from(
      new Set(scrubbedEvents.flatMap((e) => e.redactedTypes ?? []))
    );
    return {
      count: scrubbedEvents.length,
      types: uniqueTypes,
    };
  }, [data]);

  const summary = data?.summary;

  return (
    <div className="space-y-6 text-slate-100">
      {/* Header & Controls */}
      <div
        style={{ backgroundColor: '#0A0E17' }}
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-teal-500/30 p-5 shadow-lg"
      >
        <div>
          <h1 className="text-base font-semibold uppercase tracking-widest text-teal-400">
            ZeroLabz Sentinel // Live Telemetry
          </h1>
          <p className="mt-1 text-xs font-mono text-slate-400">
            Source: <code>/api/telemetry</code>
            {lastUpdated ? ` • Updated ${lastUpdated}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setAutoRefresh((prev) => !prev)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-mono font-semibold transition ${
              autoRefresh
                ? 'border-teal-400 bg-teal-950/60 text-teal-300'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            AUTO-POLL: {autoRefresh ? 'ON (5s)' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => void loadTelemetry()}
            disabled={loading}
            className="rounded-lg bg-teal-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-teal-400 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Error / Unauthenticated Banner */}
      {error && (
        <div className="rounded-xl border border-orange-500/60 bg-orange-950/40 p-4 font-mono text-xs text-orange-300">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div
            style={{ backgroundColor: '#0A0E17' }}
            className="rounded-xl border border-slate-800 p-4"
          >
            <div className="text-xs font-mono uppercase text-slate-400">Total Requests</div>
            <div className="mt-2 text-2xl font-bold text-slate-100">{summary.totalRequests}</div>
            <div className="mt-1 text-xs font-mono text-slate-400">
              Allowed:{' '}
              <span className="text-teal-300">
                {summary.totalRequests - summary.blockedRequests}
              </span>{' '}
              • Blocked: <span className="text-orange-400">{summary.blockedRequests}</span>
            </div>
          </div>

          <div
            style={{ backgroundColor: '#0A0E17' }}
            className="rounded-xl border border-slate-800 p-4"
          >
            <div className="text-xs font-mono uppercase text-slate-400">Sentinel Block Rate</div>
            <div className="mt-2 text-2xl font-bold text-orange-400">{summary.blockRatePct}%</div>
            <div className="mt-1 text-xs font-mono text-slate-400">
              HTTP 403 policy enforcements
            </div>
          </div>

          <div
            style={{ backgroundColor: '#0A0E17' }}
            className="rounded-xl border border-slate-800 p-4"
          >
            <div className="text-xs font-mono uppercase text-slate-400">PII Redactions</div>
            <div className="mt-2 text-2xl font-bold text-cyan-300">{redactionStats.count}</div>
            <div className="mt-1 truncate text-xs font-mono text-slate-400">
              {redactionStats.types.length > 0
                ? redactionStats.types.join(', ')
                : 'No PII scrubbed yet'}
            </div>
          </div>

          <div
            style={{ backgroundColor: '#0A0E17' }}
            className="rounded-xl border border-slate-800 p-4"
          >
            <div className="text-xs font-mono uppercase text-slate-400">Avg Sentinel Latency</div>
            <div className="mt-2 text-2xl font-bold text-teal-400">
              {summary.avgSentinelLatencyUs} <span className="text-sm font-normal">µs</span>
            </div>
            <div className="mt-1 text-xs font-mono text-slate-400">
              Prompt, context, history, sources & response
            </div>
          </div>

          <div
            style={{ backgroundColor: '#0A0E17' }}
            className="rounded-xl border border-slate-800 p-4"
          >
            <div className="text-xs font-mono uppercase text-slate-400">Avg Inference & Tokens</div>
            <div className="mt-2 text-2xl font-bold text-slate-100">
              {summary.avgInferenceLatencyMs}{' '}
              <span className="text-sm font-normal text-slate-400">ms</span>
            </div>
            <div className="mt-1 text-xs font-mono text-teal-300">
              {summary.totalTokens.toLocaleString()} total tokens
            </div>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      {summary && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Dual-Axis Latency Chart */}
          <div
            style={{ backgroundColor: '#0A0E17' }}
            className="rounded-xl border border-slate-800 p-5"
          >
            <h2 className="mb-4 text-xs font-mono font-semibold uppercase tracking-wider text-teal-400">
              Sentinel (µs) vs. Gemini Inference (ms)
            </h2>
            {chartData.length === 0 ? (
              <p className="py-16 text-center font-mono text-xs text-slate-500">
                No telemetry events recorded yet. Send a request to /api/chat.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} />
                    <YAxis yAxisId="us" stroke="#14b8a6" fontSize={11} />
                    <YAxis yAxisId="ms" orientation="right" stroke="#f97316" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A0E17',
                        borderColor: '#334155',
                        color: '#f1f5f9',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area
                      yAxisId="us"
                      type="monotone"
                      dataKey="sentinelUs"
                      name="Sentinel (µs)"
                      stroke="#14b8a6"
                      fill="#14b8a6"
                      fillOpacity={0.2}
                    />
                    <Area
                      yAxisId="ms"
                      type="monotone"
                      dataKey="inferenceMs"
                      name="Inference (ms)"
                      stroke="#f97316"
                      fill="#f97316"
                      fillOpacity={0.15}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Token Usage Chart */}
          <div
            style={{ backgroundColor: '#0A0E17' }}
            className="rounded-xl border border-slate-800 p-5"
          >
            <h2 className="mb-4 text-xs font-mono font-semibold uppercase tracking-wider text-teal-400">
              Token Consumption per Request
            </h2>
            {chartData.length === 0 ? (
              <p className="py-16 text-center font-mono text-xs text-slate-500">
                No token metrics recorded yet.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A0E17',
                        borderColor: '#334155',
                        color: '#f1f5f9',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      dataKey="promptTokens"
                      name="Prompt Tokens"
                      stackId="tokens"
                      fill="#14b8a6"
                    />
                    <Bar
                      dataKey="completionTokens"
                      name="Completion Tokens"
                      stackId="tokens"
                      fill="#f97316"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Audit Events Table */}
      {data && data.recentEvents.length > 0 && (
        <div
          style={{ backgroundColor: '#0A0E17' }}
          className="overflow-hidden rounded-xl border border-slate-800"
        >
          <div className="border-b border-slate-800 px-5 py-3">
            <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-teal-400">
              Recent Guardrail Events (Latest 50)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-slate-900/80 text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Model</th>
                  <th className="px-4 py-2.5">Sentinel</th>
                  <th className="px-4 py-2.5">Inference</th>
                  <th className="px-4 py-2.5">Tokens</th>
                  <th className="px-4 py-2.5">Policy / Redactions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-200">
                {data.recentEvents.map((ev, i) => {
                  const redacted = ev.redactedTypes ?? [];
                  const isRedacted = !ev.blocked && redacted.length > 0;

                  return (
                    <tr key={`${ev.timestamp}-${i}`} className="hover:bg-slate-900/40">
                      <td className="whitespace-nowrap px-4 py-2 text-slate-400">
                        {new Date(ev.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="px-4 py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            ev.blocked
                              ? 'border border-orange-500/40 bg-orange-950/70 text-orange-400'
                              : isRedacted
                              ? 'border border-cyan-500/40 bg-cyan-950/70 text-cyan-300'
                              : 'border border-teal-500/40 bg-teal-950/70 text-teal-300'
                          }`}
                        >
                          {ev.blocked ? 'BLOCKED' : isRedacted ? 'REDACTED' : 'ALLOWED'}
                        </span>
                      </td>
                      <td className="px-4 py-2">{ev.model}</td>
                      <td className="px-4 py-2 text-teal-300">{ev.sentinelLatencyUs} µs</td>
                      <td className="px-4 py-2">{ev.inferenceLatencyMs} ms</td>
                      <td className="px-4 py-2">{ev.promptTokens + ev.completionTokens}</td>
                      <td className="px-4 py-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ev.threatCategory && (
                            <span className="text-orange-300">{ev.threatCategory}</span>
                          )}
                          {redacted.map((piiType) => (
                            <span
                              key={piiType}
                              className="rounded border border-cyan-500/50 bg-cyan-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-200"
                            >
                              {piiType}
                            </span>
                          ))}
                          {!ev.threatCategory && redacted.length === 0 && (
                            <span className="text-slate-500">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}