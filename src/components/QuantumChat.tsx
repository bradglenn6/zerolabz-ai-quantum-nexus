import React, { useState } from 'react';
import { sendChatPrompt, type ChatResponse } from '../lib/nexusClient';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'sentinel-alert';
  content: string;
  metrics?: ChatResponse['metrics'];
}

export function QuantumChat({ selectedModel = 'gemini-2.5-flash' }: { selectedModel?: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || loading) return;

    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content: prompt };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const result = await sendChatPrompt(prompt, selectedModel);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: result.output,
          metrics: result.metrics,
        },
      ]);
    } catch (err: unknown) {
      const errorText = err instanceof Error ? err.message : 'Request rejected';
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'sentinel-alert',
          content: errorText,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl">
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-4 rounded-lg border ${
              msg.role === 'user'
                ? 'bg-slate-50 border-slate-200 ml-12'
                : msg.role === 'sentinel-alert'
                  ? 'bg-red-50 border-red-300 text-red-900 mr-12'
                  : 'bg-white border-slate-200 mr-12'
            }`}
          >
            <p className="text-sm text-slate-800 whitespace-pre-wrap">{msg.content}</p>
            {msg.metrics && (
              <div className="mt-2 pt-2 border-t border-slate-100 flex gap-4 text-xs text-slate-500 font-mono">
                <span>Sentinel: {msg.metrics.sentinelLatencyUs}µs</span>
                <span>Inference: {msg.metrics.inferenceLatencyMs}ms</span>
                <span>
                  Tokens: {msg.metrics.promptTokens + msg.metrics.completionTokens}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Transmit prompt through ZeroLabz Sentinel..."
          className="flex-1 px-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? 'Scanning...' : 'Send'}
        </button>
      </form>
    </div>
  );
}