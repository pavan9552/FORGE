/**
 * Local AI runtime (Ollama) client.
 *
 * FORGE never fabricates AI output: every function here reports the real state
 * of the local Ollama server. If Ollama isn't installed/running, callers get a
 * truthful error and the assistant falls back to its deterministic engine.
 *
 * Configuration is stored in `data/local-ai.json` (server-side, not committed).
 */
import { readSetting, writeSetting } from '@/lib/appSettings';

export interface LocalAIConfig {
  enabled: boolean;
  baseUrl: string;
  model: string | null;
  timeoutMs: number;
}

const SETTING_KEY = 'local-ai';

const DEFAULT_CONFIG: LocalAIConfig = {
  enabled: true,
  baseUrl: process.env.OLLAMA_URL || 'http://127.0.0.1:11434',
  model: null,
  timeoutMs: 60_000,
};

export async function getAIConfig(): Promise<LocalAIConfig> {
  try {
    const raw = (await readSetting<Partial<LocalAIConfig>>(SETTING_KEY)) ?? {};
    return {
      enabled: typeof raw.enabled === 'boolean' ? raw.enabled : DEFAULT_CONFIG.enabled,
      // An OLLAMA_URL set by the server admin (e.g. http://ollama:11434 in Docker)
      // always wins over a value saved from the UI.
      baseUrl: process.env.OLLAMA_URL
        ? DEFAULT_CONFIG.baseUrl
        : typeof raw.baseUrl === 'string' && /^https?:\/\//.test(raw.baseUrl)
          ? raw.baseUrl.replace(/\/+$/, '')
          : DEFAULT_CONFIG.baseUrl,
      model: typeof raw.model === 'string' && raw.model.trim() ? raw.model.trim() : null,
      timeoutMs:
        typeof raw.timeoutMs === 'number' && raw.timeoutMs >= 5_000 && raw.timeoutMs <= 600_000 ? raw.timeoutMs : DEFAULT_CONFIG.timeoutMs,
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export async function saveAIConfig(patch: Partial<LocalAIConfig>): Promise<LocalAIConfig> {
  const current = await getAIConfig();
  const next: LocalAIConfig = { ...current };
  if (typeof patch.enabled === 'boolean') next.enabled = patch.enabled;
  if (patch.model === null || (typeof patch.model === 'string' && patch.model.trim().length <= 200)) {
    next.model = patch.model ? patch.model.trim() : null;
  }
  if (typeof patch.baseUrl === 'string') {
    const url = patch.baseUrl.trim().replace(/\/+$/, '');
    // Local AI must stay local: only loopback hosts are accepted.
    if (!/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(url)) {
      throw new Error('Ollama URL must be a local address (http://127.0.0.1:11434 or http://localhost:11434).');
    }
    next.baseUrl = url;
  }
  if (typeof patch.timeoutMs === 'number' && patch.timeoutMs >= 5_000 && patch.timeoutMs <= 600_000) next.timeoutMs = patch.timeoutMs;
  await writeSetting(SETTING_KEY, next);
  return next;
}

export interface OllamaModel {
  name: string;
  sizeBytes: number | null;
  parameterSize: string | null;
  family: string | null;
}

export interface AIStatus {
  runtime: 'ollama';
  enabled: boolean;
  baseUrl: string;
  reachable: boolean;
  version: string | null;
  models: OllamaModel[];
  selectedModel: string | null;
  selectedModelInstalled: boolean;
  /** Model that will actually be used (selected, or the first installed one). */
  activeModel: string | null;
  error: string | null;
  checkedAt: string;
  /** True on serverless hosting (Vercel), where a local model can't run. */
  serverless: boolean;
}

async function fetchWithTimeout(url: string, init: RequestInit & { timeoutMs: number; signal?: AbortSignal }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`timed out after ${init.timeoutMs} ms`)), init.timeoutMs);
  const onAbort = () => controller.abort(init.signal?.reason ?? new Error('aborted'));
  init.signal?.addEventListener('abort', onAbort);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener('abort', onAbort);
  }
}

function describeError(err: unknown, baseUrl: string): string {
  const msg = err instanceof Error ? err.message : String(err);
  const cause = (err as { cause?: { code?: string } })?.cause?.code;
  if (cause === 'ECONNREFUSED' || /ECONNREFUSED|fetch failed/i.test(msg)) {
    return `Ollama is not running at ${baseUrl} (connection refused).`;
  }
  if (/timed out/i.test(msg)) return `Ollama did not respond in time (${msg}).`;
  return msg;
}

export async function getAIStatus(): Promise<AIStatus> {
  const config = await getAIConfig();
  const base: AIStatus = {
    runtime: 'ollama',
    enabled: config.enabled,
    baseUrl: config.baseUrl,
    reachable: false,
    version: null,
    models: [],
    selectedModel: config.model,
    selectedModelInstalled: false,
    activeModel: null,
    error: null,
    checkedAt: new Date().toISOString(),
    serverless: !!process.env.VERCEL,
  };
  // On Vercel there is no local Ollama unless the admin points OLLAMA_URL at one.
  if (base.serverless && !process.env.OLLAMA_URL) {
    return { ...base, error: 'Local AI is not available on Vercel hosting — the assistant runs in rules mode.' };
  }
  try {
    const versionRes = await fetchWithTimeout(`${config.baseUrl}/api/version`, { timeoutMs: 2_500 });
    if (!versionRes.ok) throw new Error(`Ollama responded with HTTP ${versionRes.status}`);
    const version = ((await versionRes.json()) as { version?: string }).version ?? null;
    const tagsRes = await fetchWithTimeout(`${config.baseUrl}/api/tags`, { timeoutMs: 4_000 });
    if (!tagsRes.ok) throw new Error(`Could not list models (HTTP ${tagsRes.status})`);
    const tags = (await tagsRes.json()) as {
      models?: { name: string; size?: number; details?: { parameter_size?: string; family?: string } }[];
    };
    const models: OllamaModel[] = (tags.models ?? []).map((m) => ({
      name: m.name,
      sizeBytes: typeof m.size === 'number' ? m.size : null,
      parameterSize: m.details?.parameter_size ?? null,
      family: m.details?.family ?? null,
    }));
    const selectedModelInstalled = !!config.model && models.some((m) => m.name === config.model);
    return {
      ...base,
      reachable: true,
      version,
      models,
      selectedModelInstalled,
      activeModel: selectedModelInstalled ? config.model : models[0]?.name ?? null,
      error: models.length === 0 ? 'Ollama is running but no models are installed.' : null,
    };
  } catch (err) {
    return { ...base, error: describeError(err, config.baseUrl) };
  }
}

export interface ChatTurn {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CompletionResult {
  text: string;
  model: string;
  durationMs: number;
  evalCount: number | null;
}

export class LocalAIUnavailableError extends Error {}

/** Run one non-streaming chat completion against the local model. */
export async function chatCompletion(
  messages: ChatTurn[],
  opts: { signal?: AbortSignal; timeoutMs?: number; status?: AIStatus } = {},
): Promise<CompletionResult> {
  const config = await getAIConfig();
  if (!config.enabled) throw new LocalAIUnavailableError('Local AI is turned off in Settings.');
  const status = opts.status ?? (await getAIStatus());
  if (!status.reachable) throw new LocalAIUnavailableError(status.error ?? 'Ollama is not reachable.');
  if (!status.activeModel) throw new LocalAIUnavailableError('No local model is installed in Ollama.');

  const started = Date.now();
  let res: Response;
  try {
    res = await fetchWithTimeout(`${config.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: status.activeModel, messages, stream: false, options: { temperature: 0.4 } }),
      timeoutMs: opts.timeoutMs ?? config.timeoutMs,
      signal: opts.signal,
    });
  } catch (err) {
    if (opts.signal?.aborted) throw err;
    throw new LocalAIUnavailableError(describeError(err, config.baseUrl));
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new LocalAIUnavailableError(`Ollama error (HTTP ${res.status}): ${body.slice(0, 300)}`);
  }
  const data = (await res.json()) as { message?: { content?: string }; eval_count?: number; model?: string };
  const text = data.message?.content?.trim();
  if (!text) throw new LocalAIUnavailableError('The local model returned an empty response.');
  return { text, model: data.model ?? status.activeModel, durationMs: Date.now() - started, evalCount: data.eval_count ?? null };
}
