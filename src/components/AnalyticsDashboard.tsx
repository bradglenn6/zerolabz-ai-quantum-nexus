import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { fetchTelemetry, getGatewayToken, type TelemetryResponse } from '../lib/nexusClient';

export function AnalyticsDashboard() {
  const [data, setData] = useState<TelemetryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const token = getGatewayToken();
        if (!token) {
          throw new Error('Save a gateway bearer token in Access Control to view telemetry.');
        }
        const res = await fetchTelemetry(token);
        if (active) {
          setData(res);
          setError(null);
        }
      } catch (err: unknown) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load telemetry');
        }
      }
    }

    load();
    const interval = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
        {error} — Verify your Nexus Gateway Token in Access Control.
      </div>
    );
  }

  if (!data) {
    return <div className="p-6 text-sm text-slate-500">Connecting to Sentinel telemetry...</div>;
  }

  // Reverse chronological buffer into ascending order for Recharts time-series
  const chartData = [...data.recentEvents].reverse().map((ev) => ({
    time: new Date(ev.timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    sentinelUs: ev.sentinelLatencyUs,
    tokens: ev.promptTokens + ev.completionTokens,
    blocked: ev.blocked ? 1 : 0,
  }));

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs font-medium text-slate-500 uppercase">Total Requests</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">
            {data.summary.totalRequests}
          </div>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs font-medium text-slate-500 uppercase">Sentinel Blocks</div>
          <div className="mt-1 text-2xl font-semibold text-red-600">
            {data.summary.blockedRequests} ({data.summary.blockRatePct}%)
          </div>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs font-medium text-slate-500 uppercase">Avg Guardrail Scan</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">
            {data.summary.avgSentinelLatencyUs} µs
          </div>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs font-medium text-slate-500 uppercase">Total Tokens</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">
            {data.summary.totalTokens.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Live Recharts Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 bg-white border border-slate-200 rounded-xl">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">
            Sentinel Guardrail Inspection Latency (µs)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="sentinelUs"
                  stroke="#0f172a"
                  fill="#cbd5e1"
                  name="Scan (µs)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-xl">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">
            Token Consumption per Request
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="tokens" fill="#0284c7" radius={[4, 4, 0, 0]} name="Tokens" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}