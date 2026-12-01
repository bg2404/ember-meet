/**
 * Pure pricing + token-guard math for muse-ember-1.0.
 * Kept free of server-only and node imports so unit tests can import it.
 */

export const TOKEN_GUARD = 200_000;
export const SPEND_CAP_USD = 10;

export const PRICING = {
  inputUsdPer1M: 0.1,
  cachedInputUsdPer1M: 0.004,
  outputUsdPer1M: 0.5,
  /** Output multiplier applied when prompt tokens strictly exceed the tier. */
  outputTierMultiplier: 3,
};

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  cachedInputTokens: number;
}

/** Actual cost at published muse-ember-1.0 rates (with >200K output tier). */
export function costOf(usage: TokenUsage): number {
  const cached = usage.cachedInputTokens;
  const fresh = Math.max(0, usage.promptTokens - cached);
  const outputRate =
    PRICING.outputUsdPer1M * (usage.promptTokens > TOKEN_GUARD ? PRICING.outputTierMultiplier : 1);
  return (
    (cached / 1e6) * PRICING.cachedInputUsdPer1M +
    (fresh / 1e6) * PRICING.inputUsdPer1M +
    (usage.completionTokens / 1e6) * outputRate
  );
}

/** Uncached, high-effort baseline used for "% savings" in the receipt. */
export function naiveCostOf(usage: TokenUsage): number {
  return (
    (usage.promptTokens / 1e6) * PRICING.inputUsdPer1M +
    ((usage.completionTokens / 1e6) * PRICING.outputUsdPer1M * PRICING.outputTierMultiplier)
  );
}

/** Rough token estimate used for the <200K guard before spending. */
export function estimateTokens(text: string | number): number {
  const chars = typeof text === "string" ? text.length : text;
  return Math.ceil(chars / 4);
}
