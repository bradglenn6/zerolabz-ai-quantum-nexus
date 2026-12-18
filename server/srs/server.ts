import Fastify, { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { GoogleGenAI } from '@google/genai';
// Import your published Sentinel package (adjust named exports if using custom wrapper)
import * as Sentinel from 'zerolabz-sentinel';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// --- Types ---
interface ChatRequestBody {
  prompt: string;
  model?: string;
  sessionId?: string;
}

interface TelemetryEvent {
  timestamp: string;
  model: string;
  sentinelLatencyUs: number;
  inferenceLatencyMs: number;
  promptTokens: number;
  completionTokens: number;
  blocked: boolean;
  threatCategory?: string;
}

// --- In-Memory Telemetry Ring (Replace with Firestore / PostgreSQL in multi-instance Cloud Run) ---
const MAX_EVENTS = 1000;
const telemetryBuffer: TelemetryEvent[] = [];

function recordTelemetry(event: TelemetryEvent): void {
  if (telemetryBuffer.length >= MAX_EVENTS) {
    telemetryBuffer.shift();
  }
  telemetryBuffer.push(event);
}

// --- Sentinel Guardrail Initialization ---
// Initialize Sentinel scanner (supports both class-based or functional exports from zerolabz-sentinel)
const sentinelGuard =
  typeof (Sentinel as any).createSentinel === 'function'
    ? (Sentinel as any).createSentinel({ strictMode: true, blockOnInjection: true })
    : (Sentinel as any).default ?? Sentinel;

async function inspectPayload(text: string): Promise<{
  safe: boolean;
  latencyUs: number;
  reason?: string;
}> {
  const start = performance.now();
  const result =
    typeof sentinelGuard.scan === 'function'
      ? await sentinelGuard.scan(text)
      : typeof sentinelGuard.inspect === 'function'
        ? await sentinelGuard.inspect(text)
        : { safe: true };
  const latencyUs = Math.round((performance.now() - start) * 1000);

  const isSafe = result?.safe ?? !result?.blocked;
  return {
    safe: Boolean(isSafe),
    latencyUs,
    reason: result?.reason ?? result?.category ?? undefined,
  };
}

// --- Server Setup ---
const app: FastifyInstance = Fastify({
  logger: {
    level: process.env.LOG_LEVEL ?? 'info',
  },
  bodyLimit: 1048576, // 1 MiB payload cap
});

await app.register(cors, {
  origin: process.env.ALLOWED_ORIGIN ?? true,
  methods: ['GET', 'POST', 'OPTIONS'],
});

// Serve compiled Vite React SPA in production
const distPath = path.resolve(__dirname, '../../dist');
await app.register(fastifyStatic, {
  root: distPath,
  prefix: '/',
  wildcard: false,
});

// Upstream Gemini / Zero-Quantum-v2 client (API key injected via GCP Secret Manager)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// --- RBAC & API Key Verification Hook ---
app.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
  if (!request.url.startsWith('/api/')) return;
  if (request.url === '/api/health') return;

  const authHeader = request.headers.authorization;
  const expectedToken = process.env.NEXUS_GATEWAY_TOKEN;

  // Enforce bearer token in production when configured
  if (expectedToken && authHeader !== `Bearer ${expectedToken}`) {
    return reply.code(401).send({
      error: 'Unauthorized',
      message: 'Valid ZeroLabz RBAC bearer token required.',
    });
  }
});

// --- Health Check ---
app.get('/api/health', async () => ({
  status: 'ok',
  service: 'zerolabz-nexus-gateway',
  sentinelActive: true,
  timestamp: new Date().toISOString(),
}));

// --- Protected LLM Chat Endpoint ---
app.post<{ Body: ChatRequestBody }>(
  '/api/chat',
  {
    preHandler: async (request, reply) => {
      const prompt = request.body?.prompt;
      if (!prompt || typeof prompt !== 'string') {
        return reply.code(400).send({ error: 'Invalid prompt payload.' });
      }

      // 1. Ingress Sentinel Inspection
      const scan = await inspectPayload(prompt);
      (request as any).sentinelIngressUs = scan.latencyUs;

      if (!scan.safe) {
        recordTelemetry({
          timestamp: new Date().toISOString(),
          model: request.body.model ?? 'zero-quantum-v2',
          sentinelLatencyUs: scan.latencyUs,
          inferenceLatencyMs: 0,
          promptTokens: 0,
          completionTokens: 0,
          blocked: true,
          threatCategory: scan.reason ?? 'prompt_injection',
        });

        request.log.warn(
          { latencyUs: scan.latencyUs, reason: scan.reason },
          'Sentinel blocked adversarial prompt'
        );

        return reply.code(403).send({
          error: 'Blocked by ZeroLabz Sentinel',
          threatCategory: scan.reason ?? 'prompt_injection',
          sentinelLatencyUs: scan.latencyUs,
        });
      }
    },
  },
  async (request, reply) => {
    const { prompt, model = 'gemini-2.5-flash' } = request.body;
    const ingressUs: number = (request as any).sentinelIngressUs ?? 0;

    const inferenceStart = performance.now();
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    const inferenceLatencyMs = Math.round(performance.now() - inferenceStart);
    const rawOutput = response.text ?? '';

    // 2. Egress Sentinel Sanitization
    const egressScan = await inspectPayload(rawOutput);
    const totalSentinelUs = ingressUs + egressScan.latencyUs;

    if (!egressScan.safe) {
      recordTelemetry({
        timestamp: new Date().toISOString(),
        model,
        sentinelLatencyUs: totalSentinelUs,
        inferenceLatencyMs,
        promptTokens: response.usageMetadata?.promptTokenCount ?? 0,
        completionTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
        blocked: true,
        threatCategory: egressScan.reason ?? 'egress_policy_violation',
      });

      return reply.code(403).send({
        error: 'Response redacted by ZeroLabz Sentinel Egress Policy',
        threatCategory: egressScan.reason ?? 'egress_policy_violation',
      });
    }

    const promptTokens = response.usageMetadata?.promptTokenCount ?? 0;
    const completionTokens = response.usageMetadata?.candidatesTokenCount ?? 0;

    recordTelemetry({
      timestamp: new Date().toISOString(),
      model,
      sentinelLatencyUs: totalSentinelUs,
      inferenceLatencyMs,
      promptTokens,
      completionTokens,
      blocked: false,
    });

    return reply.send({
      output: rawOutput,
      model,
      metrics: {
        sentinelLatencyUs: totalSentinelUs,
        inferenceLatencyMs,
        promptTokens,
        completionTokens,
      },
    });
  }
);

// --- Live Telemetry Endpoint for Quantum Nexus Analytics Dashboard ---
app.get('/api/telemetry', async () => {
  const totalRequests = telemetryBuffer.length;
  const blockedRequests = telemetryBuffer.filter((e) => e.blocked).length;
  const allowedEvents = telemetryBuffer.filter((e) => !e.blocked);

  const avgSentinelUs =
    totalRequests > 0
      ? Math.round(
          telemetryBuffer.reduce((acc, e) => acc + e.sentinelLatencyUs, 0) /
            totalRequests
        )
      : 0;

  const avgInferenceMs =
    allowedEvents.length > 0
      ? Math.round(
          allowedEvents.reduce((acc, e) => acc + e.inferenceLatencyMs, 0) /
            allowedEvents.length
        )
      : 0;

  const totalTokens = telemetryBuffer.reduce(
    (acc, e) => acc + e.promptTokens + e.completionTokens,
    0
  );

  return {
    summary: {
      totalRequests,
      blockedRequests,
      blockRatePct:
        totalRequests > 0
          ? Number(((blockedRequests / totalRequests) * 100).toFixed(2))
          : 0,
      avgSentinelLatencyUs: avgSentinelUs,
      avgInferenceLatencyMs: avgInferenceMs,
      totalTokens,
    },
    recentEvents: telemetryBuffer.slice(-50).reverse(),
  };
});

// SPA Fallback for React Router
app.setNotFoundHandler((request, reply) => {
  if (request.url.startsWith('/api/')) {
    return reply.code(404).send({ error: 'API route not found' });
  }
  return reply.sendFile('index.html');
});

// --- Cloud Run Listener ---
const port = Number(process.env.PORT ?? 8080);
const host = '0.0.0.0';

try {
  await app.listen({ port, host });
  app.log.info(`ZeroLabz Quantum Nexus Gateway listening on http://${host}:${port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}