import { useState } from 'react';
import {
  getSentinelPolicy,
  setSentinelPolicy,
  type SentinelPolicy,
} from '../lib/nexusClient';

interface PolicyOption {
  id: SentinelPolicy;
  title: string;
  badge: string;
  accent: string;
  description: string;
  behavior: string[];
}

const POLICY_OPTIONS: PolicyOption[] = [
  {
    id: 'strict',
    title: 'Strict Enforcement',
    badge: 'ZERO-TOLERANCE BLOCK',
    accent: 'orange',
    description:
      'Blocks both adversarial jailbreaks and any detected PII (SSN, credit card, email, API key) before upstream inference.',
    behavior: [
      'Stage 1/2 prompt injections & delimiter breakouts → HTTP 403 BLOCK',
      'Stage 3 PII / secret patterns → HTTP 403 BLOCK',
      'Egress policy violations → HTTP 403 BLOCK',
    ],
  },
  {
    id: 'redact',
    title: 'PII Redaction & Forward',
    badge: 'DEFAULT • SCRUB + FORWARD',
    accent: 'teal',
    description:
      'Blocks adversarial jailbreaks with HTTP 403 while replacing detected PII with [REDACTED_*] placeholders before forwarding.',
    behavior: [
      'Stage 1/2 prompt injections & delimiter breakouts → HTTP 403 BLOCK',
      'Stage 3 PII / secret patterns → Replaced with [REDACTED_*] & forwarded',
      'Egress response scanned and scrubbed before returning to client',
    ],
  },
  {
    id: 'audit',
    title: 'Audit & Observe Only',
    badge: 'NON-BLOCKING TELEMETRY',
    accent: 'cyan',
    description:
      'Executes full sub-millisecond Sentinel inspection and records telemetry without blocking or mutating requests.',
    behavior: [
      'Stage 1/2/3 rule hits logged in telemetry without HTTP 403 blocking',
      'Original prompt forwarded unmodified to Gemini',
      'Recommended only for baseline latency and false-positive benchmarking',
    ],
  },
];

export function Settings() {
  const [policy, setPolicy] = useState<SentinelPolicy>(() => getSentinelPolicy());
  const [savedNotice, setSavedNotice] = useState<string>('');

  const handleSelectPolicy = (nextPolicy: SentinelPolicy) => {
    setSentinelPolicy(nextPolicy);
    setPolicy(nextPolicy);
    setSavedNotice(`ZeroLabz Sentinel policy set to "${nextPolicy.toUpperCase()}".`);
  };

  return (
    <div className="space-y-6 text-slate-100">
      {/* Header */}
      <div
        style={{ backgroundColor: '#0A0E17' }}
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-teal-500/30 p-5 shadow-lg"
      >
        <div>
          <h1 className="text-base font-semibold uppercase tracking-widest text-teal-400">
            Guardrail Settings // ZeroLabz Sentinel Policy
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-400">
            Controls <code>StatelessInspectionEngine.inspect(payload, policy)</code> on ingress
            and egress.
          </p>
        </div>

        <span className="rounded-full border border-teal-400/60 bg-teal-950/60 px-3.5 py-1 font-mono text-xs font-semibold uppercase text-teal-300">
          POLICY: {policy}
        </span>
      </div>

      {savedNotice && (
        <div className="rounded-xl border border-teal-500/40 bg-teal-950/30 px-4 py-2.5 font-mono text-xs text-teal-300">
          {savedNotice}
        </div>
      )}

      {/* Policy Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {POLICY_OPTIONS.map((opt) => {
          const isActive = policy === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelectPolicy(opt.id)}
              style={{ backgroundColor: '#0A0E17' }}
              className={`flex flex-col justify-between rounded-xl border p-5 text-left transition ${
                isActive
                  ? 'border-teal-400 ring-1 ring-teal-400/40'
                  : 'border-slate-800 hover:border-slate-600'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-100">{opt.title}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                      isActive
                        ? 'border border-teal-400/60 bg-teal-950/80 text-teal-300'
                        : 'border border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {isActive ? 'ACTIVE' : 'SELECT'}
                  </span>
                </div>

                <div className="mt-1.5 font-mono text-[11px] text-orange-300">{opt.badge}</div>
                <p className="mt-3 text-xs leading-relaxed text-slate-300">{opt.description}</p>
              </div>

              <ul className="mt-4 space-y-1.5 border-t border-slate-800/80 pt-3 font-mono text-[11px] text-slate-400">
                {opt.behavior.map((line) => (
                  <li key={line}>• {line}</li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>
    </div>
  );
}