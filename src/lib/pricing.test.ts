import { describe, expect, it } from "vitest";
import {
  PRICING,
  TOKEN_GUARD,
  costOf,
  estimateTokens,
  naiveCostOf,
} from "./pricing";

describe("muse-ember-1.0 pricing", () => {
  it("uses published rates", () => {
    expect(PRICING.inputUsdPer1M).toBe(0.1);
    expect(PRICING.cachedInputUsdPer1M).toBe(0.004);
    expect(PRICING.outputUsdPer1M).toBe(0.5);
  });

  it("charges cached input at the cached rate", () => {
    const cost = costOf({ promptTokens: 1_000_000, completionTokens: 0, cachedInputTokens: 1_000_000 });
    expect(cost).toBeCloseTo(0.004, 10);
  });

  it("charges fresh input at the input rate", () => {
    const cost = costOf({ promptTokens: 1_000_000, completionTokens: 0, cachedInputTokens: 0 });
    expect(cost).toBeCloseTo(0.1, 10);
  });

  it("applies a 3x output multiplier strictly above 200K prompt tokens", () => {
    const atTier = costOf({ promptTokens: TOKEN_GUARD, completionTokens: 1_000_000, cachedInputTokens: 0 });
    const belowTier = costOf({ promptTokens: TOKEN_GUARD - 1, completionTokens: 1_000_000, cachedInputTokens: 0 });
    const aboveTier = costOf({ promptTokens: TOKEN_GUARD + 1, completionTokens: 1_000_000, cachedInputTokens: 0 });
    expect(belowTier).toBeCloseTo((TOKEN_GUARD - 1) * 0.1 / 1e6 + 0.5, 9);
    expect(atTier).toBeCloseTo(TOKEN_GUARD * 0.1 / 1e6 + 0.5, 9); // exactly at guard: no multiplier
    expect(aboveTier).toBeCloseTo((TOKEN_GUARD + 1) * 0.1 / 1e6 + 1.5, 9);
  });

  it("naive baseline is uncached with high-effort 3x output", () => {
    const usage = { promptTokens: 100_000, completionTokens: 10_000, cachedInputTokens: 90_000 };
    expect(naiveCostOf(usage)).toBeCloseTo(100_000 * 0.1 / 1e6 + 10_000 * 0.5 * 3 / 1e6, 9);
  });

  it("actual cost is far below the naive baseline when caching works", () => {
    const usage = { promptTokens: 100_000, completionTokens: 10_000, cachedInputTokens: 90_000 };
    expect(costOf(usage)).toBeLessThan(naiveCostOf(usage) / 3);
  });

  it("estimateTokens is a chars/4 heuristic", () => {
    expect(estimateTokens("abcd")).toBe(1);
    expect(estimateTokens(8)).toBe(2);
  });
});
