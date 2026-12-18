import React, { useState } from 'react';
import {
  AVAILABLE_MODELS,
  getSelectedModel,
  setSelectedModel,
} from '../lib/nexusClient';

export function Models() {
  const [selectedModel, setActiveModel] = useState<string>(() => getSelectedModel());
  const [customModel, setCustomModel] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string>('');

  const handleSelectModel = (modelId: string) => {
    const cleaned = modelId.trim();
    if (!cleaned) return;
    setSelectedModel(cleaned);
    setActiveModel(cleaned);
    setSavedNotice(`Active gateway model updated to ${cleaned}.`);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customModel.trim()) return;
    handleSelectModel(customModel);
    setCustomModel('');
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
            Model Routing // Gemini Upstream
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-400">
            Select the target model passed to <code>POST /api/chat</code>.
          </p>
        </div>

        <div className="rounded-full border border-teal-400/60 bg-teal-950/60 px-3.5 py-1 font-mono text-xs font-semibold text-teal-300">
          ACTIVE: {selectedModel}
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-xl border border-teal-500/40 bg-teal-950/30 px-4 py-2.5 font-mono text-xs text-teal-300">
          {savedNotice}
        </div>
      )}

      {/* Model Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {AVAILABLE_MODELS.map((model) => {
          const isActive = selectedModel === model.id;
          return (
            <button
              key={model.id}
              type="button"
              onClick={() => handleSelectModel(model.id)}
              style={{ backgroundColor: '#0A0E17' }}
              className={`flex flex-col justify-between rounded-xl border p-5 text-left transition ${
                isActive
                  ? 'border-teal-400 ring-1 ring-teal-400/40'
                  : 'border-slate-800 hover:border-slate-600'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-100">{model.name}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                      isActive
                        ? 'border border-teal-400/60 bg-teal-950/80 text-teal-300'
                        : 'border border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {isActive ? 'SELECTED' : 'SELECT'}
                  </span>
                </div>

                <div className="mt-1 font-mono text-xs text-teal-400/90">{model.id}</div>
                <p className="mt-3 text-xs leading-relaxed text-slate-300">{model.summary}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 font-mono text-[11px] text-slate-400">
                <span>{model.tier}</span>
                <span>Context: {model.contextWindow}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Custom Model Override */}
      <form
        onSubmit={handleCustomSubmit}
        style={{ backgroundColor: '#0A0E17' }}
        className="flex flex-col gap-3 rounded-xl border border-slate-800 p-5 sm:flex-row sm:items-center"
      >
        <div className="flex-1">
          <label className="block font-mono text-xs uppercase tracking-wider text-slate-400">
            Custom Gemini Model Identifier
          </label>
          <input
            type="text"
            value={customModel}
            onChange={(e) => setCustomModel(e.target.value)}
            placeholder="e.g., gemini-3.8-flash"
            spellCheck={false}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-teal-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={!customModel.trim()}
          className="rounded-lg bg-teal-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-teal-400 disabled:opacity-50 sm:mt-5"
        >
          Apply Custom ID
        </button>
      </form>
    </div>
  );
}