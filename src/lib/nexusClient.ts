const TOKEN_STORAGE_KEY = 'zerolabz_nexus_token';
const MODEL_STORAGE_KEY = 'zerolabz_nexus_model';
const POLICY_STORAGE_KEY = 'zerolabz_nexus_policy';
const ASSISTANT_MODE_STORAGE_KEY = 'zerolabz_nexus_assistant_mode';

export type SentinelPolicy = 'strict' | 'redact' | 'audit';
export type AssistantMode = 'assistant' | 'coding' | 'research' | 'systems' | 'unigas';

export interface ChatTurn {
  role: 'user' | 'model';
  content: string;
}

export interface ModelOption {
  id: string;
  name: string;
  tier: string;
  contextWindow: string;
  summary: string;
}

export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
export const DEFAULT_POLICY: SentinelPolicy = 'redact';

export const AVAILABLE_MODELS: ModelOption[] = [
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash-Lite',
    tier: 'Default • Ultra-Low Latency',
    contextWindow: '1M tokens',
    summary: 'Optimized for high-throughput gateway traffic and sub-second inference.',
  },
  {
    id: 'gemini-3.5-flash',
    name: 'Gemini 3.5 Flash',
    tier: 'Balanced • Multimodal',
    contextWindow: '1M tokens',
    summary: 'Balanced speed and reasoning for structured analysis and code tasks.',
  },
  {
    id: 'gemini-3.6-flash',
    name: 'Gemini 3.6 Flash',
    tier: 'Next-Gen Flash • Agentic',
    contextWindow: '1M tokens',
    summary: 'Enhanced reasoning and tool-use accuracy at Flash-tier latency.',
  },
  {
    id: 'gemini-3.1-pro-preview',
    name: 'Gemini 3.1 Pro Preview',
    tier: 'Deep Reasoning',
    contextWindow: '1M tokens',
    summary: 'Maximum reasoning depth for complex security audits and architecture synthesis.',
  },
];

export interface TelemetrySummary {
  totalRequests: number;
  blockedRequests: number;
  blockRatePct: number;
  avgSentinelLatencyUs: number;
  avgInferenceLatencyMs: number;
  totalTokens: number;
}

export interface TelemetryEvent {
  timestamp: string;
  model: string;
  policy?: SentinelPolicy;
  sentinelLatencyUs: number;
  inferenceLatencyMs: number;
  promptTokens: number;
  completionTokens: number;
  blocked: boolean;
  threatCategory?: string;
  redactedTypes?: string[];
}

export interface TelemetryResponse {
  summary: TelemetrySummary;
  recentEvents: TelemetryEvent[];
}

export interface ChatResponse {
  output: string;
  model: string;
  sources?: Array<{ title: string; url: string }>;
  withheldSourceCount?: number;
  metrics: {
    policy?: SentinelPolicy;
    sentinelLatencyUs: number;
    inferenceLatencyMs: number;
    promptTokens: number;
    completionTokens: number;
    redactedTypes?: string[];
  };
}

export const ASSISTANT_MODES: Array<{ id: AssistantMode; label: string; description: string }> = [
  { id: 'assistant', label: 'Personal assistant', description: 'Planning, follow-through, and grounded recognition' },
  { id: 'coding', label: 'Coding partner', description: 'Code design, debugging, and implementation guidance' },
  { id: 'research', label: 'Research analyst', description: 'Live public-source research with citations' },
  { id: 'systems', label: 'ZeroLabz systems', description: 'Public documentation for Sentinel/Xero and ZeroLabz projects' },
  { id: 'unigas', label: 'UniGas Web3', description: 'Public UniGas docs, gasless design, and security analysis' },
];

export function getAssistantMode(): AssistantMode {
  const stored = sessionStorage.getItem(ASSISTANT_MODE_STORAGE_KEY)?.trim();
  return ASSISTANT_MODES.some((mode) => mode.id === stored)
    ? (stored as AssistantMode)
    : 'assistant';
}

export function setAssistantMode(mode: AssistantMode): void {
  sessionStorage.setItem(ASSISTANT_MODE_STORAGE_KEY, mode);
}

export function getGatewayToken(): string {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY)?.trim() ?? '';
}

export function setGatewayToken(token: string): void {
  const cleaned = token.trim();
  if (cleaned) {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, cleaned);
  } else {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function clearGatewayToken(): void {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function getSelectedModel(): string {
  return sessionStorage.getItem(MODEL_STORAGE_KEY)?.trim() || DEFAULT_MODEL;
}

export function setSelectedModel(modelId: string): void {
  const cleaned = modelId.trim();
  sessionStorage.setItem(MODEL_STORAGE_KEY, cleaned || DEFAULT_MODEL);
}

export function getSentinelPolicy(): SentinelPolicy {
  const stored = sessionStorage.getItem(POLICY_STORAGE_KEY)?.trim();
  if (stored === 'strict' || stored === 'redact' || stored === 'audit') {
    return stored;
  }
  return DEFAULT_POLICY;
}

export function setSentinelPolicy(policy: SentinelPolicy): void {
  sessionStorage.setItem(POLICY_STORAGE_KEY, policy);
}

function getApiBase(): string {
  return (import.meta.env.VITE_NEXUS_API_BASE as string | undefined)?.replace(/\/$/, '') ?? '';
}

export async function fetchTelemetry(tokenOverride?: string): Promise<TelemetryResponse> {
  const token = (tokenOverride ?? getGatewayToken()).trim();
  const res = await fetch(`${getApiBase()}/api/telemetry`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (res.status === 401) {
    throw new Error('401 Unauthorized — check your gateway bearer credential.');
  }
  if (!res.ok) {
    throw new Error(`Telemetry request failed (${res.status})`);
  }

  return res.json();
}

export async function sendChatPrompt(
  prompt: string,
  model = getSelectedModel(),
  policy = getSentinelPolicy(),
  mode = getAssistantMode(),
  history: ChatTurn[] = [],
  workspaceContext?: string
): Promise<ChatResponse> {
  const token = getGatewayToken();
  const res = await fetch(`${getApiBase()}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ prompt, model, policy, mode, history, workspaceContext }),
  });

  const data = await res.json().catch(() => ({}));

  if (res.status === 401) {
    throw new Error('401 Unauthorized — save a valid gateway bearer token in Access Control.');
  }
  if (res.status === 403) {
    throw new Error(
      `Blocked by ZeroLabz Sentinel (${data.threatCategory ?? 'POLICY_VIOLATION'}) [${data.policy ?? policy}]`
    );
  }
  if (!res.ok) {
    throw new Error(data.message ?? data.error ?? `Gateway error (${res.status})`);
  }

  return data as ChatResponse;
}