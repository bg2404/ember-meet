import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { FALLBACK_VENUES } from "./fallback-venues";
import { autocomplete, hasPlacesKey, perPersonMinutes, placeDetails, searchPlaces } from "./places";
import type { PlaceResult } from "./places";

const mockFetch = vi.fn();

beforeEach(() => {
  mockFetch.mockReset();
  vi.stubGlobal("fetch", mockFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const venue: PlaceResult = {
  placeId: "ChIJtest",
  name: "Test Spot",
  lat: 25.78,
  lng: -80.13,
};

describe("perPersonMinutes", () => {
  it("returns an empty Map without calling fetch when places is empty", async () => {
    const result = await perPersonMinutes(
      [{ id: "a", lat: 25.8, lng: -80.13, costing: "auto" }],
      [],
    );
    expect(result).toEqual(new Map());
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("returns an empty Map without calling fetch when people is empty", async () => {
    const result = await perPersonMinutes([], [venue]);
    expect(result).toEqual(new Map());
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("returns null minutes and does not throw when Valhalla 400s", async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 400, text: async () => "bad request" });
    const result = await perPersonMinutes(
      [{ id: "a", lat: 25.8, lng: -80.13, costing: "auto" }],
      [venue],
    );
    expect(result.get("ChIJtest")).toEqual([{ personId: "a", minutes: null }]);
  });

  it("maps Valhalla seconds to minutes for one person and venue", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        sources_to_targets: [[{ time: 600, distance: 2.1, cost: 1000 }]],
      }),
    });
    const result = await perPersonMinutes(
      [{ id: "a", lat: 25.8, lng: -80.13, costing: "auto" }],
      [venue],
    );
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(result.get("ChIJtest")).toEqual([{ personId: "a", minutes: 10 }]);
  });
});

describe("zero-key fallback (no GOOGLE_MAPS_API_KEY)", () => {
  const bboxGeometry = {
    type: "Polygon" as const,
    coordinates: [[[-80.3, 25.6], [-80.1, 25.6], [-80.1, 25.9], [-80.3, 25.9], [-80.3, 25.6]]],
  };

  beforeEach(() => {
    vi.stubEnv("GOOGLE_MAPS_API_KEY", "");
  });

  it("hasPlacesKey is false when the key is unset", () => {
    expect(hasPlacesKey()).toBe(false);
  });

  it("searchPlaces returns real South Florida fallback venues without throwing", async () => {
    const results = await searchPlaces("tacos", bboxGeometry, 20);
    expect(results.length).toBeGreaterThan(0);
    for (const r of results) {
      expect(r.placeId.startsWith("demo-")).toBe(true);
      expect(r.lat).toBeGreaterThan(24.5);
      expect(r.lat).toBeLessThan(27);
      expect(r.lng).toBeGreaterThan(-81);
      expect(r.lng).toBeLessThan(-79.5);
    }
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("autocomplete returns matching fallback neighborhoods", async () => {
    const suggestions = await autocomplete("coral");
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions[0].placeId.startsWith("demo-loc-")).toBe(true);
    expect(suggestions[0].name).toContain("Coral Gables");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("fallback coverage has at least 100 venues with unique ids and valid SoFla bounds", () => {
    expect(FALLBACK_VENUES.length).toBeGreaterThanOrEqual(100);
    const ids = FALLBACK_VENUES.map((v) => v.placeId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const v of FALLBACK_VENUES) {
      expect(v.placeId.startsWith("demo-")).toBe(true);
      expect(v.lat).toBeGreaterThanOrEqual(25.6);
      expect(v.lat).toBeLessThanOrEqual(26.25);
      expect(v.lng).toBeGreaterThanOrEqual(-80.45);
      expect(v.lng).toBeLessThanOrEqual(-80.08);
      expect(v.reviews.length).toBe(2);
    }
  });

  it("searchPlaces with forceFallback returns fallback venues even when a key is set", async () => {
    vi.stubEnv("GOOGLE_MAPS_API_KEY", "test-key");
    expect(hasPlacesKey()).toBe(true);
    const results = await searchPlaces("tacos", bboxGeometry, 20, { forceFallback: true });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].placeId.startsWith("demo-")).toBe(true);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("placeDetails resolves a fallback neighborhood and venue", async () => {
    const loc = await placeDetails("demo-loc-brickell");
    expect(loc?.name).toBe("Brickell");
    expect(loc?.photoNames).toEqual([]);
    const venue = await placeDetails("demo-coyo-taco");
    expect(venue?.name).toBe("Coyo Taco Wynwood");
    await expect(placeDetails("demo-nope")).resolves.toBeNull();
  });
});
