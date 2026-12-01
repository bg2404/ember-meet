import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { perPersonMinutes } from "./places";
import type { PlaceResult } from "./places";

const mockFetch = vi.fn();

beforeEach(() => {
  mockFetch.mockReset();
  vi.stubGlobal("fetch", mockFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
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
