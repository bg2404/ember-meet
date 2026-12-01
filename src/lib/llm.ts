import "server-only";
import { readFileSync, existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { PRICING, SPEND_CAP_USD, TOKEN_GUARD, costOf, estimateTokens, naiveCostOf } from "./pricing";

export { PRICING };

// ---------------------------------------------------------------------------
// Server-only LLM client for muse-ember-1.0 (Meta OpenAI-compatible API)
// with a persistent $10 spend-cap ledger and local disk cache.
// ---------------------------------------------------------------------------

// On Vercel the project filesystem is read-only outside /tmp, so fall back to
// the only writable scratch dir.
const cacheDir = process.env.VERCEL
  ? join("/tmp", ".ember-cache")
  : join(process.cwd(), ".ember-cache");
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
  try {
    await mkdir(cacheDir, { recursive: true });
    await writeFile(ledgerPath, JSON.stringify(ledger, null, 2));
  } catch {
    // Read-only filesystem (e.g. Vercel): the call already succeeded; never
    // fail the request over ledger persistence.
  }
  return ledger.spentUsd;
}

export { costOf, estimateTokens };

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
  /** Provider-side prompt cache key (e.g. "ember-triage-v1"). */
  promptCacheKey?: string;
  /**
   * BYOK Meta API key override (session-scoped). When non-empty it is used
   * as the Bearer token instead of MODEL_API_KEY. Never logged and never
   * included in the disk-cache key.
   */
  apiKeyOverride?: string;
  /** When true, skip reading the disk response cache (ledger still recorded). */
  bypassCache?: boolean;
}

function cacheKey(options: ChatOptions): string {
  // Images are intentionally excluded from the key: the photo identity for a
  // call is pinned by cacheKeyPayload (e.g. venue placeIds), so a probe with
  // no images must match the run with images. This lets callers check the
  // disk cache before downloading photos at all.
  const payload = JSON.stringify({
    developer: options.developer ?? "",
    system: options.system,
    user: options.user,
    effort: options.reasoningEffort,
    extra: options.cacheKeyPayload ?? null,
  });
  return createHash("sha256").update(payload).digest("hex");
}

/** Probe: would this exact call replay from disk at $0? */
export async function isChatCached(options: ChatOptions): Promise<boolean> {
  if (options.bypassCache) return false;
  return (await readCache(cacheKey(options))) !== null;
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
  try {
    await mkdir(modelCacheDir, { recursive: true });
    await writeFile(join(modelCacheDir, `${key}.json`), JSON.stringify(result, null, 2));
  } catch {
    // Read-only filesystem: skip caching rather than failing the request.
  }
}

function modelConfig(apiKeyOverride?: string): { base: string; model: string; key: string } {
  const base = process.env.MODEL_API_BASE || "https://api.meta.ai/v1";
  const model = process.env.EMBER_MODEL || "muse-ember-1.0";
  const trimmedOverride = apiKeyOverride?.trim();
  const key = trimmedOverride ? trimmedOverride : process.env.MODEL_API_KEY;
  if (!key) throw new Error("MODEL_API_KEY is not configured");
  return { base: base.replace(/\/$/, ""), model, key };
}

/** Strip markdown fences and extract the outer {...} JSON object. */
function extractJson(content: string): string {
  let text = content.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(text);
  if (fenced) text = fenced[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    return text.slice(start, end + 1);
  }
  return text;
}

function parseJsonLenient(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    try {
      return JSON.parse(extractJson(content));
    } catch {
      return null;
    }
  }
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
  const cfg = modelConfig(options.apiKeyOverride);

  const promptChars =
    (options.developer ?? "").length +
    options.system.length +
    options.user.length;
  if (estimateTokens(promptChars) > TOKEN_GUARD) {
    throw new Error(`Prompt exceeds ${TOKEN_GUARD} token guard`);
  }

  const key = cacheKey(options);
  const hit = options.bypassCache ? null : await readCache(key);
  if (hit) return { ...(hit as ChatResult<T>), cached: true };

  // Enforce the $10 cap BEFORE spending: refuse when the worst-case cost of
  // this call (full-price prompt estimate + max output) would breach it.
  const ledger = readLedger();
  const promptEstimate = estimateTokens(promptChars) + (options.imagesBase64?.length ?? 0) * 600;
  const worstCase =
    (promptEstimate / 1e6) * PRICING.inputUsdPer1M +
    ((options.maxTokens ?? 2048) / 1e6) * PRICING.outputUsdPer1M * PRICING.outputTierMultiplier;
  if (ledger.spentUsd + worstCase > SPEND_CAP_USD) {
    throw new Error(
      `Spend cap: worst-case $${worstCase.toFixed(4)} would exceed $${SPEND_CAP_USD} (spent $${ledger.spentUsd.toFixed(4)})`,
    );
  }

  const userText = options.user;
  const userContent: unknown[] = [{ type: "text", text: userText }];
  for (const img of options.imagesBase64 ?? []) {
    userContent.push({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${img}` } });
  }

  const messages: { role: string; content: unknown }[] = [];
  if (options.developer) messages.push({ role: "developer", content: options.developer });
  messages.push({ role: "system", content: options.system });
  messages.push({ role: "user", content: userContent });

  const callCompletion = async () => {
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
        ...(options.promptCacheKey ? { prompt_cache_key: options.promptCacheKey } : {}),
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Model API failed (${res.status}): ${body.slice(0, 300)}`);
    }
    return (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: unknown;
    };
  };

  // Parse strictly first, then leniently (markdown fences / outer-brace
  // extraction), and retry the completion once if output is still unusable.
  let json = await callCompletion();
  const combinedUsage = toUsage(json.usage);
  let data: T | null = null;
  for (let attempt = 0; attempt < 2 && data === null; attempt++) {
    const content = json.choices?.[0]?.message?.content;
    if (content) data = parseJsonLenient(content) as T | null;
    if (data === null && attempt === 0) {
      json = await callCompletion();
      const retryUsage = toUsage(json.usage);
      combinedUsage.promptTokens += retryUsage.promptTokens;
      combinedUsage.completionTokens += retryUsage.completionTokens;
      combinedUsage.cachedInputTokens += retryUsage.cachedInputTokens;
    }
  }
  if (data === null) throw new Error("Model returned non-JSON output");

  const usage = combinedUsage;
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
  const naiveCostUsd = naiveCostOf({ promptTokens, completionTokens, cachedInputTokens });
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
