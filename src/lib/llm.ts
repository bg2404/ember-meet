import "server-only";
import { readFileSync, existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// Server-only LLM client for muse-ember-1.0 (Meta OpenAI-compatible API)
// with a persistent $10 spend-cap ledger and local disk cache.
// ---------------------------------------------------------------------------

const SPEND_CAP_USD = 10;
const TOKEN_GUARD = 200_000;

// Declared pricing (USD per 1M tokens). Cached prefix input is the stated
// $0.004/1M rate; non-cached rates are the published Ember list prices.
export const PRICING = {
  cachedInputUsdPer1M: 0.004,
  inputUsdPer1M: 1.2,
  outputUsdPer1M: 3.6,
};

const cacheDir = join(process.cwd(), ".ember-cache");
const ledgerPath = join(cacheDir, "spend-ledger.json");
const modelCacheDir = join(cacheDir, "model-cache");

export interface Usage {
  promptTokens: number;
  completionTokens: number;
  cachedInputTokens: number;
}

export interface ChatResult<T> {
  data: T;
  usage: Usage;
  costUsd: number;
  cached: boolean;
}

interface LedgerEntry {
  ts: string;
  route: string;
  costUsd: number;
  promptTokens: number;
  completionTokens: number;
  cachedInputTokens: number;
}

export interface ReceiptCall {
  ts: string;
  route: string;
  promptTokens: number;
  completionTokens: number;
  cachedInputTokens: number;
  costUsd: number;
  cacheHitPct: number;
}

export interface Receipt {
  spentUsd: number;
  capUsd: number;
  remainingUsd: number;
  calls: ReceiptCall[];
  totals: {
    promptTokens: number;
    completionTokens: number;
    cachedInputTokens: number;
    cacheHitPct: number;
    maxPromptTokens: number;
    under200K: boolean;
    naiveCostUsd: number;
    savingsPct: number;
  };
}

interface Ledger {
  spentUsd: number;
  entries: LedgerEntry[];
}

function readLedger(): Ledger {
  if (!existsSync(ledgerPath)) return { spentUsd: 0, entries: [] };
  try {
    const parsed = JSON.parse(readFileSync(ledgerPath, "utf-8")) as Ledger;
    return { spentUsd: parsed.spentUsd ?? 0, entries: parsed.entries ?? [] };
  } catch {
    return { spentUsd: 0, entries: [] };
  }
}

async function appendLedger(entry: LedgerEntry): Promise<number> {
  const ledger = readLedger();
  ledger.spentUsd = +(ledger.spentUsd + entry.costUsd).toFixed(6);
  ledger.entries.push(entry);
  await mkdir(cacheDir, { recursive: true });
  await writeFile(ledgerPath, JSON.stringify(ledger, null, 2));
  return ledger.spentUsd;
}

export function costOf(usage: Usage): number {
  const cached = usage.cachedInputTokens;
  const fresh = Math.max(0, usage.promptTokens - cached);
  return (
    (cached / 1e6) * PRICING.cachedInputUsdPer1M +
    (fresh / 1e6) * PRICING.inputUsdPer1M +
    (usage.completionTokens / 1e6) * PRICING.outputUsdPer1M
  );
}

/** Rough token estimate used for the <200K guard before spending. */
export function estimateTokens(text: string | number): number {
  const chars = typeof text === "string" ? text.length : text;
  return Math.ceil(chars / 4);
}

export interface ChatOptions {
  route: string;
  /** Prefix used identically across calls for KV/prefix caching. */
  developer?: string;
  system: string;
  user: string;
  reasoningEffort: "minimal" | "medium";
  /**
   * Images to attach to the user message as base64 data URLs (512px venue
   * photos). The API receives them in the user turn, never the rubric turn,
   * so the developer prefix stays cache-stable.
   */
  imagesBase64?: string[];
  /** Disk-cache key payload; identical payloads cost $0 on replay. */
  cacheKeyPayload?: unknown;
  maxTokens?: number;
}

function cacheKey(options: ChatOptions): string {
  const payload = JSON.stringify({
    developer: options.developer ?? "",
    system: options.system,
    user: options.user,
    images: (options.imagesBase64 ?? []).map((img) => createHash("sha256").update(img.slice(0, 1024)).update(String(img.length)).digest("hex")),
    effort: options.reasoningEffort,
    extra: options.cacheKeyPayload ?? null,
  });
  return createHash("sha256").update(payload).digest("hex");
}

async function readCache(key: string): Promise<ChatResult<unknown> | null> {
  const path = join(modelCacheDir, `${key}.json`);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, "utf-8")) as ChatResult<unknown>;
  } catch {
    return null;
  }
}

async function writeCache(key: string, result: ChatResult<unknown>): Promise<void> {
  await mkdir(modelCacheDir, { recursive: true });
  await writeFile(join(modelCacheDir, `${key}.json`), JSON.stringify(result, null, 2));
}

function modelConfig(): { base: string; model: string; key: string } {
  const base = process.env.MODEL_API_BASE;
  const model = process.env.EMBER_MODEL;
  const key = process.env.MODEL_API_KEY;
  if (!base || !model || !key) throw new Error("Model API is not configured (MODEL_API_BASE / EMBER_MODEL / MODEL_API_KEY)");
  return { base: base.replace(/\/$/, ""), model, key };
}

function toUsage(raw: unknown): Usage {
  const u = (raw ?? {}) as {
    prompt_tokens?: number;
    completion_tokens?: number;
    prompt_tokens_details?: { cached_tokens?: number };
  };
  return {
    promptTokens: u.prompt_tokens ?? 0,
    completionTokens: u.completion_tokens ?? 0,
    cachedInputTokens: u.prompt_tokens_details?.cached_tokens ?? 0,
  };
}

/**
 * Calls the model with strict-JSON chat completions. Enforces the token
 * guard and the $10 spend cap; replays disk cache at $0.
 */
export async function chatJson<T>(options: ChatOptions): Promise<ChatResult<T>> {
  const cfg = modelConfig();

  const promptChars =
    (options.developer ?? "").length +
    options.system.length +
    options.user.length;
  if (estimateTokens(promptChars) > TOKEN_GUARD) {
    throw new Error(`Prompt exceeds ${TOKEN_GUARD} token guard`);
  }

  const key = cacheKey(options);
  const hit = await readCache(key);
  if (hit) return { ...(hit as ChatResult<T>), cached: true };

  const ledger = readLedger();
  const userText = options.user;
  const userContent: unknown[] = [{ type: "text", text: userText }];
  for (const img of options.imagesBase64 ?? []) {
    userContent.push({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${img}` } });
  }

  const messages: { role: string; content: unknown }[] = [];
  if (options.developer) messages.push({ role: "developer", content: options.developer });
  messages.push({ role: "system", content: options.system });
  messages.push({ role: "user", content: userContent });

  const res = await fetch(`${cfg.base}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.key}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      messages,
      response_format: { type: "json_object" },
      reasoning_effort: options.reasoningEffort,
      max_tokens: options.maxTokens ?? 2048,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Model API failed (${res.status}): ${body.slice(0, 300)}`);
  }
  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: unknown;
  };
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error("Model returned no content");
  let data: T;
  try {
    data = JSON.parse(content) as T;
  } catch {
    throw new Error("Model returned non-JSON output");
  }

  const usage = toUsage(json.usage);
  const costUsd = +costOf(usage).toFixed(6);

  if (ledger.spentUsd + costUsd > SPEND_CAP_USD) {
    throw new Error(`Spend cap: next call would exceed $${SPEND_CAP_USD} (spent $${ledger.spentUsd.toFixed(4)})`);
  }
  await appendLedger({
    ts: new Date().toISOString(),
    route: options.route,
    costUsd,
    promptTokens: usage.promptTokens,
    completionTokens: usage.completionTokens,
    cachedInputTokens: usage.cachedInputTokens,
  });

  const result: ChatResult<T> = { data, usage, costUsd, cached: false };
  await writeCache(key, result as ChatResult<unknown>);
  return result;
}

export function spendStatus(): { spentUsd: number; capUsd: number; entries: number } {
  const ledger = readLedger();
  return { spentUsd: ledger.spentUsd, capUsd: SPEND_CAP_USD, entries: ledger.entries.length };
}

export function receipt(): Receipt {
  const ledger = readLedger();
  const calls: ReceiptCall[] = ledger.entries.map((e) => ({
    ts: e.ts,
    route: e.route,
    promptTokens: e.promptTokens,
    completionTokens: e.completionTokens,
    cachedInputTokens: e.cachedInputTokens ?? 0,
    costUsd: e.costUsd,
    cacheHitPct: e.promptTokens > 0 ? ((e.cachedInputTokens ?? 0) / e.promptTokens) * 100 : 0,
  }));
  const promptTokens = calls.reduce((a, c) => a + c.promptTokens, 0);
  const cachedInputTokens = calls.reduce((a, c) => a + c.cachedInputTokens, 0);
  const completionTokens = calls.reduce((a, c) => a + c.completionTokens, 0);
  const maxPromptTokens = calls.reduce((a, c) => Math.max(a, c.promptTokens), 0);
  const naiveCostUsd =
    (promptTokens / 1e6) * PRICING.inputUsdPer1M +
    (completionTokens / 1e6) * PRICING.outputUsdPer1M;
  const savingsPct = naiveCostUsd > 0 ? ((naiveCostUsd - ledger.spentUsd) / naiveCostUsd) * 100 : 0;
  return {
    spentUsd: ledger.spentUsd,
    capUsd: SPEND_CAP_USD,
    remainingUsd: Math.max(0, SPEND_CAP_USD - ledger.spentUsd),
    calls,
    totals: {
      promptTokens,
      completionTokens,
      cachedInputTokens,
      cacheHitPct: promptTokens > 0 ? (cachedInputTokens / promptTokens) * 100 : 0,
      maxPromptTokens,
      under200K: maxPromptTokens < TOKEN_GUARD,
      naiveCostUsd,
      savingsPct,
    },
  };
}
