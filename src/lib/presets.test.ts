import { describe, expect, it } from "vitest";

import { PRESETS } from "./presets";

describe("built-in preset defaults", () => {
  it("gives each preset a distinct vibe and must-haves", () => {
    const byId = new Map(PRESETS.map((p) => [p.id, p]));
    expect(byId.get("date-night")).toMatchObject({
      vibe: "Cozy wine & cocktails",
      mustHaves: ["Date Night", "Great Cocktails", "Easy Conversation"],
    });
    expect(byId.get("mixed-commute")).toMatchObject({
      vibe: "Casual craft drinks & bites",
      mustHaves: ["Craft Drinks", "Patio", "Quick Bites"],
    });
    expect(byId.get("suburb-brunch")).toMatchObject({
      vibe: "Sunny weekend brunch",
      mustHaves: ["Great Brunch", "Outdoor Patio", "Easy Parking"],
    });
    expect(byId.get("north-coast")).toMatchObject({
      vibe: "Waterfront seafood & drinks",
      mustHaves: ["Waterfront", "Seafood", "Casual Vibe"],
    });
    expect(byId.get("south-fl-crew")).toMatchObject({
      vibe: "Lively dinner or rooftop lounge",
      mustHaves: ["Group Friendly", "Outdoor Patio", "Late Night"],
    });
  });

  it("uses different vibes and must-haves across presets", () => {
    const vibes = PRESETS.map((p) => p.vibe);
    const mustHaves = PRESETS.map((p) => (p.mustHaves ?? []).join("|"));
    expect(new Set(vibes).size).toBe(PRESETS.length);
    expect(new Set(mustHaves).size).toBe(PRESETS.length);
  });
});
