import { Key, Shield, ShieldCheck } from 'lucide-react';

export function AccessControl() {
  return (
    <div className="p-8 min-h-full bg-slate-50 space-y-8">
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
            </div>
            <h3 className="font-semibold text-slate-800">Gateway Authentication</h3>
            <p className="text-sm text-slate-500 mt-1">A shared bearer credential is required. Individual RBAC is not implemented.</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
             <div className="w-10 h-10 bg-rose-50 rounded-lg flex items-center justify-center mb-4">
              <Key className="w-5 h-5 text-rose-600" />
            </div>
            <h3 className="font-semibold text-slate-800">Provider Credentials</h3>
            <p className="text-sm text-slate-500 mt-1">Gemini credentials are configured server-side and are not exposed by the UI.</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
             <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center mb-4">
              <Shield className="w-5 h-5 text-emerald-600" />
            </div>
            <h3 className="font-semibold text-slate-800">PQC Status</h3>
            <p className="text-sm text-slate-500 mt-1">No post-quantum cryptographic primitives or key lifecycle are implemented in this app.</p>
          </div>
        </div>
      </div>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="font-semibold text-slate-900">Current product scope</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Guided coding and planning chat, public-source research with citations, and a user-entered
            local task/benchmark tracker. This version does not execute generated code, inspect local
            repositories, connect to private GitHub data, read live blockchain state, perform wallet
            operations, or run automations.
          </p>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="font-semibold text-slate-900">Trust boundaries and PQC-ZTA gaps</h2>
          <p className="mt-1 text-sm text-slate-600">
            Implemented boundary: browser → shared-token gateway → Sentinel ingress → Gemini →
            Sentinel egress → browser. Public-search modes add Google Search; retrieved page content
            bypasses pre-inference Sentinel inspection, as disclosed in chat.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-semibold text-slate-800">Controls currently implemented</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
              <li>Fail-closed startup, minimum 32-byte gateway secret, constant-time comparison.</li>
              <li>Cross-origin disabled unless explicit allowed origins are configured.</li>
              <li>Allowlisted assistant modes, bounded prompt/history/context, and Sentinel checks.</li>
              <li>Browser-local workspace data is only shared when the user opts in.</li>
            </ul>
          </div>
          <div className="rounded-lg border border-orange-200 bg-orange-50 p-4">
            <h3 className="text-sm font-semibold text-slate-800">Not implemented / deployment responsibility</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              <li>Per-user identity/RBAC, device posture, secret rotation, or identity attestation.</li>
              <li>ML-KEM/ML-DSA, PQ key lifecycle, signed audit records, or crypto agility.</li>
              <li>HTTPS/TLS termination, network policy, rate limiting, and production monitoring.</li>
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <a className="text-blue-700 underline" href="https://csrc.nist.gov/pubs/sp/800/207/final" target="_blank" rel="noopener noreferrer">
            NIST SP 800-207 · Zero Trust Architecture
          </a>
          <a className="text-blue-700 underline" href="https://csrc.nist.gov/pubs/fips/203/final" target="_blank" rel="noopener noreferrer">
            NIST FIPS 203 · ML-KEM
          </a>
          <a className="text-blue-700 underline" href="https://csrc.nist.gov/pubs/fips/204/final" target="_blank" rel="noopener noreferrer">
            NIST FIPS 204 · ML-DSA
          </a>
        </div>
        <p className="text-xs text-slate-500">
          These are architecture references, not a claim that this application is PQC-compliant,
          certified, or a complete Zero Trust deployment.
        </p>
      </section>
    </div>
  );
}
