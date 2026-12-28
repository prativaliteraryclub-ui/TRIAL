import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const PORT = Number(process.env.PORT) || 3000;
const REQUEST_TIMEOUT_MS = Number(process.env.API_TIMEOUT_MS) || 45_000;
const STREAM_TIMEOUT_MS = Number(process.env.STREAM_TIMEOUT_MS) || 60_000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_MAX_ENTRIES = 100;
const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_API_MAX = 30;
const RATE_LIMIT_HEALTH_MAX = 120;

// --- Structured JSON Logger (never logs secrets, tokens, or raw user payloads) ---
function logEvent(level: 'info' | 'warn' | 'error', event: string, meta: Record<string, unknown> = {}) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    service: 'sheetcraft-api',
    ...meta,
  };
  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

// --- Security Headers (iframe-safe: no X-Frame-Options) ---
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  next();
});

// --- Request Tracing & p50/p95/p99 Rolling Latency Metrics ---
interface RequestWithMeta extends Request {
  requestId?: string;
}

const latencyWindow: number[] = [];
const LATENCY_WINDOW_MAX = 200;
let totalRequests = 0;
let totalErrors = 0;

function recordLatency(ms: number, isError: boolean) {
  totalRequests += 1;
  if (isError) totalErrors += 1;
  latencyWindow.push(ms);
  if (latencyWindow.length > LATENCY_WINDOW_MAX) {
    latencyWindow.shift();
  }
}

function percentile(values: number[], p: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Math.round(sorted[idx] * 10) / 10;
}

app.use((req: RequestWithMeta, res: Response, next: NextFunction) => {
  const incoming = req.header('x-request-id');
  const validIncoming =
    incoming && /^[a-zA-Z0-9_-]{4,64}$/.test(incoming) ? incoming : undefined;
  const reqId = validIncoming || crypto.randomUUID();
  req.requestId = reqId;
  res.setHeader('X-Request-Id', reqId);

  const startedAt = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const isApi = req.path.startsWith('/api/');
    if (isApi) {
      recordLatency(durationMs, res.statusCode >= 500);
      logEvent(res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info', 'http_request', {
        requestId: reqId,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Math.round(durationMs * 10) / 10,
      });
    }
  });
  next();
});

// --- Brotli / Gzip Compression (skips streaming NDJSON so chunks flush immediately) ---
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/api/spreadsheets/stream') {
    next();
    return;
  }

  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const supportsBr = /\bbr\b/i.test(acceptEncoding);
  const supportsGzip = /\bgzip\b/i.test(acceptEncoding);
  if (!supportsBr && !supportsGzip) {
    next();
    return;
  }

  const origJson = res.json.bind(res);
  res.json = (body: unknown) => {
    const jsonString = JSON.stringify(body);
    if (jsonString.length < 512) {
      return origJson(body);
    }

    const buf = Buffer.from(jsonString, 'utf8');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Vary', 'Accept-Encoding');

    if (supportsBr) {
      const compressed = zlib.brotliCompressSync(buf, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
      });
      res.setHeader('Content-Encoding', 'br');
      res.setHeader('Content-Length', String(compressed.length));
      return res.send(compressed);
    }

    const compressed = zlib.gzipSync(buf, { level: 5 });
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Content-Length', String(compressed.length));
    return res.send(compressed);
  };

  next();
});

// --- Sliding-Window Rate Limiter (stateless-friendly per-IP safeguard) ---
const rateBuckets = new Map<string, number[]>();

function createRateLimiter(maxRequests: number, scope: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${scope}:${ip}`;
    const now = Date.now();
    const cutoff = now - RATE_LIMIT_WINDOW_MS;
    const hits = (rateBuckets.get(key) || []).filter((t) => t > cutoff);

    if (hits.length >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((hits[0] + RATE_LIMIT_WINDOW_MS - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.status(429).json({ error: 'Too many requests. Please pause briefly and try again.' });
      return;
    }

    hits.push(now);
    rateBuckets.set(key, hits);
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - hits.length)));
    next();
  };
}

// Periodically prune stale buckets so memory stays bounded
const pruneInterval = setInterval(() => {
  const cutoff = Date.now() - RATE_LIMIT_WINDOW_MS;
  for (const [k, hits] of rateBuckets.entries()) {
    const fresh = hits.filter((t) => t > cutoff);
    if (fresh.length === 0) rateBuckets.delete(k);
    else rateBuckets.set(k, fresh);
  }
  const now = Date.now();
  for (const [k, entry] of responseCache.entries()) {
    if (entry.expiresAt <= now) responseCache.delete(k);
  }
  for (const [k, entry] of idempotencyStore.entries()) {
    if (entry.expiresAt <= now) idempotencyStore.delete(k);
  }
}, 60_000);
pruneInterval.unref?.();

// --- Bounded In-Memory TTL Cache (Redis-compatible interface) ---
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry<unknown>>();
const idempotencyStore = new Map<string, CacheEntry<{ status: number; body: unknown }>>();

function getCache<T>(key: string): T | null {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    responseCache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCache<T>(key: string, value: T, ttlMs = CACHE_TTL_MS): void {
  if (responseCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function cacheKeyFrom(parts: unknown[]): string {
  return crypto.createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 32);
}

// --- Circuit Breaker & Timeout Guard for Upstream AI Calls ---
type CircuitState = 'closed' | 'open' | 'half-open';
const breaker = {
  state: 'closed' as CircuitState,
  failures: 0,
  threshold: 5,
  cooldownMs: 30_000,
  openedAt: 0,
};

function canCallUpstream(): boolean {
  if (breaker.state === 'closed') return true;
  if (breaker.state === 'open' && Date.now() - breaker.openedAt >= breaker.cooldownMs) {
    breaker.state = 'half-open';
    return true;
  }
  return breaker.state === 'half-open';
}

function markUpstreamSuccess() {
  breaker.failures = 0;
  breaker.state = 'closed';
}

function markUpstreamFailure() {
  breaker.failures += 1;
  if (breaker.failures >= breaker.threshold) {
    breaker.state = 'open';
    breaker.openedAt = Date.now();
    logEvent('warn', 'circuit_breaker_opened', { failures: breaker.failures });
  }
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s.`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Parse JSON body (bounded to 4MB)
app.use(express.json({ limit: '4mb' }));

// Reject malformed JSON cleanly instead of dumping stack traces
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }
  next(err);
});

const apiLimiter = createRateLimiter(RATE_LIMIT_API_MAX, 'ai');
const healthLimiter = createRateLimiter(RATE_LIMIT_HEALTH_MAX, 'health');

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getIdempotencyKey(req: Request): string | null {
  const raw = req.header('x-idempotency-key');
  if (!raw || !/^[a-zA-Z0-9_-]{8,128}$/.test(raw)) return null;
  return `${req.path}:${raw}`;
}

const WorkbookSchema = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short workbook title without extension' },
    filename: { type: 'string', description: 'Clean filename ending in .xlsx' },
    category: {
      type: 'string',
      enum: ['Finance', 'Business', 'Education', 'Human Resources', 'Events', 'Personal Productivity'],
    },
    summary: { type: 'string', description: '1-2 sentence executive summary of the workbook' },
    sheets: {
      type: 'array',
      description: '1 to 4 structured worksheets',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Short Excel tab name, max 30 chars' },
          columns: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                key: { type: 'string' },
                header: { type: 'string' },
                width: { type: 'number' },
                format: { type: 'string', enum: ['text', 'currency', 'number', 'percent', 'date'] },
              },
              required: ['key', 'header', 'width', 'format'],
            },
          },
          rows: {
            type: 'array',
            description: 'Data rows. Each row is an array of string or number cell values matching columns order. Use live Excel formulas starting with = where appropriate (e.g. =SUM(B2:B8), =B2-C2).',
            items: {
              type: 'array',
              items: { type: 'string' },
            },
          },
        },
        required: ['name', 'columns', 'rows'],
      },
    },
  },
  required: ['title', 'filename', 'category', 'summary', 'sheets'],
};

const GenerateBodySchema = z.object({
  prompt: z.string().min(3).max(4000),
  attachedData: z.string().max(120000).optional(),
  attachedFilename: z.string().max(160).optional(),
  maxSheets: z.number().int().min(1).max(8).optional().default(3),
  currency: z.string().max(8).optional().default('USD'),
});

const CellValueSchema = z
  .union([z.string(), z.number(), z.boolean(), z.null(), z.undefined()])
  .transform((v) => (v == null ? '' : String(v)));

const ModifyBodySchema = z.object({
  instruction: z.string().trim().min(1).max(2000),
  workbook: z.object({
    title: z.string().optional().default('Workbook'),
    filename: z.string().optional().default('workbook.xlsx'),
    category: z.string().optional(),
    summary: z.string().optional(),
    sheets: z.array(
      z.object({
        name: z.string().optional().default('Sheet 1'),
        columns: z.array(
          z.object({
            key: z.string().optional().default('col'),
            header: z.string().optional().default(''),
            width: z.union([z.number(), z.string()]).optional().transform((v) => Number(v) || 14),
            format: z.string().optional().default('text'),
          })
        ),
        rows: z.array(z.array(CellValueSchema)),
      })
    ),
  }),
  maxSheets: z.number().int().min(1).max(8).optional().default(3),
});

const AnalyzeDataSchema = z.object({
  rawData: z.string().min(3).max(120000),
  instruction: z.string().max(2000).optional(),
  filename: z.string().max(160).optional(),
  currency: z.string().max(8).optional().default('USD'),
});

function parseGeminiJson(rawText: string | undefined) {
  if (!rawText) throw new Error('Empty response received from Gemini.');
  const trimmed = rawText.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(trimmed);
}

app.get('/api/health', healthLimiter, (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'SheetCraft API',
    uptimeSec: Math.round(process.uptime()),
    circuitState: breaker.state,
    cacheEntries: responseCache.size,
    requests: totalRequests,
    errorRate: totalRequests ? Math.round((totalErrors / totalRequests) * 1000) / 10 : 0,
    latencyMs: {
      p50: percentile(latencyWindow, 50),
      p95: percentile(latencyWindow, 95),
      p99: percentile(latencyWindow, 99),
    },
  });
});

app.post('/api/spreadsheets/generate', apiLimiter, async (req: Request, res: Response) => {
  const idemKey = getIdempotencyKey(req);
  if (idemKey) {
    const saved = idempotencyStore.get(idemKey);
    if (saved && saved.expiresAt > Date.now()) {
      res.setHeader('X-Idempotent-Replay', 'true');
      res.status(saved.value.status).json(saved.value.body);
      return;
    }
  }

  const parsed = GenerateBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a clear spreadsheet prompt (3–4000 characters).' });
    return;
  }

  const cKey = cacheKeyFrom(['generate', parsed.data.prompt, parsed.data.currency, parsed.data.maxSheets, parsed.data.attachedData || '']);
  const cached = getCache<unknown>(cKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.json({ workbook: cached });
    return;
  }

  if (!canCallUpstream()) {
    res.status(503).json({ error: 'The spreadsheet service is cooling down after repeated errors. Please try again shortly.' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const { prompt, attachedData, attachedFilename, maxSheets, currency } = parsed.data;
    const inputParts = [
      `User request: ${prompt}`,
      `Preferred currency: ${currency}`,
      `Maximum worksheets allowed: ${Math.min(maxSheets, 4)}`,
      attachedData
        ? `Attached file (${attachedFilename || 'data.csv'}):\n${attachedData.slice(0, 60000)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are SheetCraft, an expert financial and operations spreadsheet architect. Return ONLY valid JSON matching the schema. Produce realistic, immediately useful multi-tab Excel workbooks with clear headers, clean numbers (no currency symbols inside numeric strings so Excel formulas work cleanly), and genuine live Excel formulas starting with = (such as =SUM(B2:B6), =AVERAGE(C2:C6), =B2-C2, =D2/B2) referencing exact 1-indexed Excel coordinates where row 1 is the header row. Keep row counts concise (6 to 15 rows per sheet including totals). Include a Total row at the bottom when numeric columns exist. Never invent fake third-party brand logos.',
        input: inputParts,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: WorkbookSchema,
        },
        store: false,
      }),
      REQUEST_TIMEOUT_MS,
      'Workbook generation'
    );

    markUpstreamSuccess();
    const workbook = parseGeminiJson(interaction.output_text);
    setCache(cKey, workbook);
    const body = { workbook };
    if (idemKey) {
      idempotencyStore.set(idemKey, { value: { status: 200, body }, expiresAt: Date.now() + IDEMPOTENCY_TTL_MS });
    }
    res.setHeader('X-Cache', 'MISS');
    res.json(body);
  } catch (err: unknown) {
    markUpstreamFailure();
    const message = err instanceof Error ? err.message : 'Failed to generate spreadsheet.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/spreadsheets/modify', apiLimiter, async (req: Request, res: Response) => {
  const idemKey = getIdempotencyKey(req);
  if (idemKey) {
    const saved = idempotencyStore.get(idemKey);
    if (saved && saved.expiresAt > Date.now()) {
      res.setHeader('X-Idempotent-Replay', 'true');
      res.status(saved.value.status).json(saved.value.body);
      return;
    }
  }

  const parsed = ModifyBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid modification instruction and workbook.' });
    return;
  }

  if (!canCallUpstream()) {
    res.status(503).json({ error: 'The spreadsheet service is cooling down after repeated errors. Please try again shortly.' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const { instruction, workbook, maxSheets } = parsed.data;

    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are SheetCraft, an expert spreadsheet editor. Modify the provided workbook strictly according to the user instruction while preserving existing intact rows, columns, and live Excel formulas starting with =. Keep numeric cell strings plain (no currency symbol prefixes inside cells) and format columns via the format property. Return ONLY valid JSON matching the schema.',
        input: `Instruction: ${instruction}\nMaximum worksheets allowed: ${maxSheets}\n\nCurrent workbook JSON:\n${JSON.stringify(workbook)}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: WorkbookSchema,
        },
        store: false,
      }),
      REQUEST_TIMEOUT_MS,
      'Workbook update'
    );

    markUpstreamSuccess();
    const updated = parseGeminiJson(interaction.output_text);
    const body = { workbook: updated };
    if (idemKey) {
      idempotencyStore.set(idemKey, { value: { status: 200, body }, expiresAt: Date.now() + IDEMPOTENCY_TTL_MS });
    }
    res.json(body);
  } catch (err: unknown) {
    markUpstreamFailure();
    const message = err instanceof Error ? err.message : 'Failed to modify spreadsheet.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/spreadsheets/analyze-data', apiLimiter, async (req: Request, res: Response) => {
  const idemKey = getIdempotencyKey(req);
  if (idemKey) {
    const saved = idempotencyStore.get(idemKey);
    if (saved && saved.expiresAt > Date.now()) {
      res.setHeader('X-Idempotent-Replay', 'true');
      res.status(saved.value.status).json(saved.value.body);
      return;
    }
  }

  const parsed = AnalyzeDataSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please paste valid CSV, TSV, receipt, or structured text data.' });
    return;
  }

  const cKey = cacheKeyFrom(['analyze', parsed.data.rawData, parsed.data.instruction || '', parsed.data.currency]);
  const cached = getCache<unknown>(cKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.json({ workbook: cached });
    return;
  }

  if (!canCallUpstream()) {
    res.status(503).json({ error: 'The analysis service is cooling down after repeated errors. Please try again shortly.' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const { rawData, instruction, filename, currency } = parsed.data;

    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are SheetCraft Data Dump analyzer. Clean, normalize, deduplicate, and structure messy raw text, CSV, receipts, or pasted tables into a crisp formatted Excel workbook with 1 to 3 tabs (e.g., Cleaned Data, Summary). Add real Excel formulas starting with = in Summary or Total rows referencing exact row/col coordinates. Keep numeric values as plain numeric strings so formulas compute cleanly. Return ONLY valid JSON matching the schema.',
        input: [
          filename ? `Source filename: ${filename}` : '',
          `Preferred currency: ${currency}`,
          instruction ? `Extra instruction: ${instruction}` : 'Clean and organize into a structured workbook with summary formulas.',
          `Raw Data:\n${rawData.slice(0, 60000)}`,
        ]
          .filter(Boolean)
          .join('\n\n'),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: WorkbookSchema,
        },
        store: false,
      }),
      REQUEST_TIMEOUT_MS,
      'Data analysis'
    );

    markUpstreamSuccess();
    const workbook = parseGeminiJson(interaction.output_text);
    setCache(cKey, workbook);
    const body = { workbook };
    if (idemKey) {
      idempotencyStore.set(idemKey, { value: { status: 200, body }, expiresAt: Date.now() + IDEMPOTENCY_TTL_MS });
    }
    res.setHeader('X-Cache', 'MISS');
    res.json(body);
  } catch (err: unknown) {
    markUpstreamFailure();
    const message = err instanceof Error ? err.message : 'Failed to analyze data dump.';
    res.status(500).json({ error: message });
  }
});

const StreamBodySchema = z.object({
  mode: z.enum(['build', 'analyze', 'formula']).default('build'),
  prompt: z.string().trim().min(1, 'Please enter a prompt for ore.').max(4000),
  attachedData: z.string().max(120000).optional(),
  attachedFilename: z.string().max(160).optional(),
  workbook: ModifyBodySchema.shape.workbook.optional(),
  maxSheets: z.number().int().min(1).max(8).optional().default(4),
  currency: z.string().max(8).optional().default('USD'),
});

app.post('/api/spreadsheets/stream', apiLimiter, async (req: RequestWithMeta, res: Response) => {
  const parsed = StreamBodySchema.safeParse(req.body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    logEvent('warn', 'stream_validation_failed', {
      requestId: req.requestId,
      path: issue?.path?.join('.') || '',
      message: issue?.message || 'Invalid request',
    });
    res.status(400).json({
      error: issue?.path?.length
        ? `Invalid request (${issue.path.join('.')}): ${issue.message}`
        : 'Please provide a clear prompt for ore.',
    });
    return;
  }

  if (!canCallUpstream()) {
    res.status(503).json({ error: 'ore is cooling down after repeated errors. Please try again in a moment.' });
    return;
  }

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const send = (payload: Record<string, unknown>) => {
    if (!res.writableEnded) {
      res.write(`${JSON.stringify(payload)}\n`);
    }
  };

  try {
    const { mode, prompt, attachedData, attachedFilename, workbook: existingWb, maxSheets, currency } = parsed.data;
    send({ type: 'status', text: 'Understanding your request...' });

    const ai = getGeminiClient();
    let systemInstruction = '';
    let input = '';

    if (mode === 'analyze' && attachedData) {
      send({ type: 'status', text: `Examining ${attachedFilename || 'your attached data'}...` });
      send({ type: 'status', text: 'Organizing the data...' });
      systemInstruction =
        'You are ore, the expert spreadsheet assistant inside SheetCraft. Clean, normalize, deduplicate, and structure raw CSV, TSV, JSON, receipt, or text data into a crisp Excel workbook with 1 to 3 tabs (e.g., Cleaned Data, Summary). Add real Excel formulas starting with = in Summary or Total rows referencing exact row/col coordinates. Keep numeric values as plain numeric strings so formulas compute cleanly. Return ONLY valid JSON matching the schema.';
      input = [
        attachedFilename ? `Source filename: ${attachedFilename}` : '',
        `Preferred currency: ${currency}`,
        `Instruction: ${prompt}`,
        `Raw Data:\n${attachedData.slice(0, 60000)}`,
      ]
        .filter(Boolean)
        .join('\n\n');
    } else if (existingWb) {
      send({ type: 'status', text: `Examining ${existingWb.filename || existingWb.title}...` });
      send({ type: 'status', text: mode === 'formula' ? 'Generating formulas...' : 'Updating your workbook...' });
      systemInstruction =
        'You are ore, the expert spreadsheet assistant inside SheetCraft. Modify the provided workbook strictly according to the user instruction while preserving intact rows, columns, and live Excel formulas starting with =. Keep numeric cell strings plain (no currency symbol prefixes inside cells) and format columns via the format property. Return ONLY valid JSON matching the schema.';
      input = `Instruction: ${prompt}\nMaximum worksheets allowed: ${Math.min(maxSheets, 4)}\n\nCurrent workbook JSON:\n${JSON.stringify(existingWb)}`;
    } else {
      send({ type: 'status', text: mode === 'formula' ? 'Generating formulas...' : 'Building your workbook...' });
      systemInstruction =
        'You are ore, the expert spreadsheet architect inside SheetCraft. Return ONLY valid JSON matching the schema. Produce realistic, immediately useful multi-tab Excel workbooks with clear headers, clean numbers (no currency symbols inside numeric strings so Excel formulas work cleanly), and genuine live Excel formulas starting with = referencing exact 1-indexed Excel coordinates where row 1 is the header row. Keep row counts concise (6 to 15 rows per sheet including totals). Include a Total row at the bottom when numeric columns exist.';
      input = [
        `User request: ${prompt}`,
        `Preferred currency: ${currency}`,
        `Maximum worksheets allowed: ${Math.min(maxSheets, 4)}`,
        attachedData ? `Attached file (${attachedFilename || 'data.csv'}):\n${attachedData.slice(0, 60000)}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');
    }

    const heartbeatStages = [
      'Structuring columns and formulas...',
      'Double-checking formula references...',
      'Putting finishing touches on your workbook...',
    ];
    let heartbeatIdx = 0;
    const heartbeatTimer = setInterval(() => {
      if (res.writableEnded) return;
      const label = heartbeatStages[heartbeatIdx % heartbeatStages.length];
      heartbeatIdx += 1;
      send({ type: 'status', text: label });
    }, 7000);

    let interaction;
    try {
      interaction = await withTimeout(
        ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: systemInstruction,
          input,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: WorkbookSchema,
          },
          store: false,
        }),
        STREAM_TIMEOUT_MS,
        'ore response'
      );
    } finally {
      clearInterval(heartbeatTimer);
    }

    markUpstreamSuccess();
    send({ type: 'status', text: 'Validating formulas and sheets...' });
    const workbook = parseGeminiJson(interaction.output_text) as {
      title: string;
      filename: string;
      category?: string;
      summary?: string;
      sheets: Array<{ name: string; columns: Array<{ header: string }>; rows: string[][] }>;
    };

    const sheets = Array.isArray(workbook.sheets) ? workbook.sheets : [];
    const totalRows = sheets.reduce((sum, s) => sum + (Array.isArray(s.rows) ? s.rows.length : 0), 0);
    const formulas: string[] = [];
    for (const s of sheets) {
      for (const row of s.rows || []) {
        for (const cell of row || []) {
          if (typeof cell === 'string' && cell.startsWith('=') && formulas.length < 4 && !formulas.includes(cell)) {
            formulas.push(cell);
          }
        }
      }
    }

    const sheetBullets = sheets
      .map((s) => `- **${s.name}** — ${s.columns?.length || 0} columns, ${s.rows?.length || 0} rows`)
      .join('\n');

    const lines = [
      workbook.summary ||
        `${existingWb ? 'Updated' : 'Built'} **${workbook.title}** with ${sheets.length} ${sheets.length === 1 ? 'sheet' : 'sheets'} and ${totalRows} rows.`,
      '',
      '### Workbook structure',
      sheetBullets,
    ];

    if (formulas.length > 0) {
      lines.push('', '### Sample formulas included', `\`\`\`excel\n${formulas.join('\n')}\n\`\`\``);
    }

    const fullMarkdown = lines.join('\n');
    const tokens = fullMarkdown.match(/\S+\s*/g) || [fullMarkdown];
    for (let i = 0; i < tokens.length; i += 3) {
      const piece = tokens.slice(i, i + 3).join('');
      send({ type: 'chunk', text: piece });
    }

    send({ type: 'result', workbook, explanation: fullMarkdown });
    res.end();
  } catch (err: unknown) {
    markUpstreamFailure();
    const message = err instanceof Error ? err.message : 'Failed to process request.';
    send({ type: 'error', error: message });
    res.end();
  }
});

// --- Support Query Form Endpoint (routes to sheetcraft@gmail.com) ---
const QUERY_RECIPIENT = 'sheetcraft@gmail.com';
const SupportQuerySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required').max(160),
  subject: z.string().trim().min(2, 'Subject is required').max(160),
  message: z.string().trim().min(8, 'Please enter at least 8 characters').max(2500),
});

app.post(
  '/api/support-query',
  createRateLimiter(8, 'support_query'),
  express.json({ limit: '16kb' }),
  async (req: RequestWithMeta, res: Response) => {
    const parsed = SupportQuerySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check your form details.',
      });
      return;
    }

    const { name, email, subject, message } = parsed.data;
    const referenceId = crypto.randomBytes(4).toString('hex').toUpperCase();

    logEvent('info', 'support_query_received', {
      requestId: req.requestId,
      referenceId,
      recipient: QUERY_RECIPIENT,
      subjectLength: subject.length,
      messageLength: message.length,
    });

    // Optional email delivery if RESEND_API_KEY is provided in environment
    let deliveredViaProvider = false;
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      try {
        const providerRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.SUPPORT_FROM_EMAIL || 'SheetCraft <onboarding@resend.dev>',
            to: [QUERY_RECIPIENT],
            reply_to: email,
            subject: `[SheetCraft Query #${referenceId}] ${subject}`,
            text: `From: ${name} <${email}>\nReference: #${referenceId}\n\n${message}`,
          }),
        });
        deliveredViaProvider = providerRes.ok;
      } catch (err: unknown) {
        logEvent('warn', 'support_query_provider_failed', {
          referenceId,
          message: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }

    const mailtoSubject = encodeURIComponent(`[SheetCraft Query #${referenceId}] ${subject}`);
    const mailtoBody = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nReference: #${referenceId}\n\n${message}`
    );

    res.status(200).json({
      ok: true,
      referenceId,
      recipient: QUERY_RECIPIENT,
      delivered: deliveredViaProvider,
      mailtoUrl: `mailto:${QUERY_RECIPIENT}?subject=${mailtoSubject}&body=${mailtoBody}`,
    });
  }
);

// Serve robots.txt and sitemap.xml explicitly in both dev and production
app.get('/robots.txt', (_req: Request, res: Response) => {
  const file = path.resolve(__dirname, 'public', 'robots.txt');
  res.type('text/plain');
  if (fs.existsSync(file)) {
    res.sendFile(file);
    return;
  }
  res.send('User-agent: *\nAllow: /\nDisallow: /api/\n');
});

app.get('/sitemap.xml', (_req: Request, res: Response) => {
  const file = path.resolve(__dirname, 'public', 'sitemap.xml');
  res.type('application/xml');
  if (fs.existsSync(file)) {
    res.sendFile(file);
    return;
  }
  res.status(404).send('');
});

// Fallback JSON error handler for unexpected API errors (no stack leaks)
app.use('/api', (err: unknown, req: RequestWithMeta, res: Response, _next: NextFunction) => {
  logEvent('error', 'unhandled_api_error', {
    requestId: req.requestId,
    message: err instanceof Error ? err.message : 'Unknown error',
  });
  res.status(500).json({ error: 'Unexpected server error.' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (/\.(webp|jpg|jpeg|png|svg|woff2|js|css)$/i.test(filePath) && filePath.includes('assets')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    logEvent('info', 'server_started', { port: PORT, env: isProd ? 'production' : 'development' });
  });

  // Graceful shutdown for stateless container scaling / restarts
  const shutdown = (signal: string) => {
    logEvent('info', 'server_shutting_down', { signal });
    server.close(() => {
      clearInterval(pruneInterval);
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref?.();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  logEvent('error', 'server_start_failed', { message: err instanceof Error ? err.message : String(err) });
  process.exit(1);
});
