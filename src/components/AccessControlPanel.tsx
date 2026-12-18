import React, { useEffect, useState } from 'react';
import {
  clearGatewayToken,
  fetchTelemetry,
  getGatewayToken,
  setGatewayToken,
  type TelemetrySummary,
} from '../lib/nexusClient';

type AuthState = 'idle' | 'verifying' | 'authenticated' | 'unauthorized' | 'error';

interface AccessControlPanelProps {
  onAuthChange?: (authenticated: boolean) => void;
}

export const AccessControlPanel: React.FC<AccessControlPanelProps> = ({ onAuthChange }) => {
  const [tokenInput, setTokenInput] = useState<string>(() => getGatewayToken());
  const [showToken, setShowToken] = useState(false);
  const [status, setStatus] = useState<AuthState>('idle');
  const [message, setMessage] = useState<string>('Paste the shared gateway bearer token to unlock telemetry and chat.');
  const [summary, setSummary] = useState<TelemetrySummary | null>(null);

  const verifyToken = async (candidateToken: string) => {
    const trimmed = candidateToken.trim();
    if (!trimmed) {
      setStatus('idle');
      setSummary(null);
      setMessage('No bearer token configured.');
      onAuthChange?.(false);
      return;
    }

    setStatus('verifying');
    setMessage('Validating token against /api/telemetry...');

    try {
      const data = await fetchTelemetry(trimmed);
      setGatewayToken(trimmed);
      setSummary(data.summary);
      setStatus('authenticated');
      setMessage('Gateway bearer token verified. This authenticates access to the gateway, not an individual user identity.');
      onAuthChange?.(true);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Verification failed.';
      setSummary(null);
      if (errMsg.startsWith('401')) {
        setStatus('unauthorized');
        setMessage(errMsg);
      } else {
        setStatus('error');
        setMessage(errMsg);
      }
      onAuthChange?.(false);
    }
  };

  useEffect(() => {
    const existing = getGatewayToken();
    if (existing) {
      void verifyToken(existing);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void verifyToken(tokenInput);
  };

  const handleRevoke = () => {
    clearGatewayToken();
    setTokenInput('');
    setSummary(null);
    setStatus('idle');
    setMessage('Session token cleared.');
    onAuthChange?.(false);
  };

  const badgeStyle: Record<AuthState, string> = {
    idle: 'border-slate-600 text-slate-300 bg-slate-800/60',
    verifying: 'border-cyan-500/60 text-cyan-300 bg-cyan-950/50',
    authenticated: 'border-teal-400 text-teal-300 bg-teal-950/60',
    unauthorized: 'border-orange-500 text-orange-300 bg-orange-950/60',
    error: 'border-red-500 text-red-300 bg-red-950/60',
  };

  const badgeLabel: Record<AuthState, string> = {
    idle: 'UNCONFIGURED',
    verifying: 'VERIFYING',
    authenticated: 'AUTHORIZED',
    unauthorized: 'UNAUTHORIZED',
    error: 'GATEWAY ERROR',
  };

  return (
    <section
      style={{ backgroundColor: '#0A0E17' }}
      className="rounded-xl border border-teal-500/30 p-5 text-slate-100 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-teal-400">
            Access Control // Shared Gateway Credential
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Stored in sessionStorage only — verified against <code>/api/telemetry</code>. This is not per-user RBAC.
          </p>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-xs font-mono font-semibold tracking-wider ${badgeStyle[status]}`}
        >
          {badgeLabel[status]}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <input
            type={showToken ? 'text' : 'password'}
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Paste NEXUS_GATEWAY_TOKEN..."
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 pr-16 font-mono text-sm text-slate-100 placeholder-slate-500 focus:border-teal-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowToken((prev) => !prev)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs font-mono text-slate-400 hover:text-teal-300"
          >
            {showToken ? 'HIDE' : 'SHOW'}
          </button>
        </div>

        <button
          type="submit"
          disabled={status === 'verifying'}
          className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-teal-400 disabled:opacity-50"
        >
          {status === 'verifying' ? 'Verifying...' : 'Verify & Save'}
        </button>

        <button
          type="button"
          onClick={handleRevoke}
          className="rounded-lg border border-orange-500/60 px-4 py-2 text-sm font-semibold text-orange-400 transition hover:bg-orange-500/10"
        >
          Clear
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <span
          className={
            status === 'authenticated'
              ? 'text-teal-300'
              : status === 'unauthorized' || status === 'error'
              ? 'text-orange-400'
              : 'text-slate-400'
          }
        >
          {message}
        </span>

        {summary && (
          <span className="text-slate-400">
            Reqs: <strong className="text-slate-200">{summary.totalRequests}</strong> | Blocked:{' '}
            <strong className="text-orange-400">{summary.blockedRequests}</strong> | Avg Sentinel:{' '}
            <strong className="text-teal-300">{summary.avgSentinelLatencyUs} µs</strong>
          </span>
        )}
      </div>
    </section>
  );
};