import { describe, expect, it } from "vitest";
import { intersect, maxCardinalitySubset } from "./geometry";
import type { IsoGeometry } from "./types";

// Small squares around different points (degrees ~ 1 unit grid).
function square(centerX: number, centerY: number, half = 1): IsoGeometry {
  return {
    type: "Polygon",
    coordinates: [
      [
        [centerX - half, centerY - half],
        [centerX + half, centerY - half],
        [centerX + half, centerY + half],
        [centerX - half, centerY + half],
        [centerX - half, centerY - half],
      ],
    ],
  };
}

describe("intersect edge cases", () => {
  it("returns null for zero geometries", () => {
    expect(intersect([])).toBeNull();
  });

  it("returns the geometry itself for a single geometry", () => {
    const g = square(0, 0);
    expect(intersect([g])).toBe(g);
  });
});

describe("N-way Turf intersection", () => {
  it("intersects overlapping polygons", () => {
    const a = square(0, 0);
    const b = square(1, 0); // overlaps a on [0,1]
    expect(intersect([a, b])).not.toBeNull();
  });

  it("returns null for disjoint polygons", () => {
    expect(intersect([square(0, 0), square(10, 10)])).toBeNull();
  });

  it("returns null when any polygon is disjoint from the rest", () => {
    const a = square(0, 0);
    const b = square(1, 0);
    const c = square(50, 50);
    expect(intersect([a, b, c])).toBeNull();
  });

  it("handles 4-way overlap", () => {
    const geoms = [square(0, 0, 2), square(0.5, 0), square(0, 0.5), square(0.5, 0.5)];
    expect(intersect(geoms)).not.toBeNull();
  });
});

describe("maximum-cardinality partial overlap", () => {
  const mk = (id: string, geom: IsoGeometry) => ({ id, geometry: geom });

  it("finds the largest overlapping subgroup when full overlap is empty", () => {
    const cases = [
      mk("a", square(0, 0)),
      mk("b", square(1, 0)),
      mk("c", square(40, 40)), // disjoint from both
    ];
    const best = maxCardinalitySubset(cases);
    expect(best).not.toBeNull();
    expect(best!.included.map((i) => i.id).sort()).toEqual(["a", "b"]);
  });

  it("returns null when no pair overlaps", () => {
    const cases = [mk("a", square(0, 0)), mk("b", square(10, 10)), mk("c", square(50, 50))];
    expect(maxCardinalitySubset(cases)).toBeNull();
  });

  it("prefers larger cardinality, then larger area", () => {
    // a,b,c all overlap each other; d only overlaps a.
    const cases = [
      mk("a", square(0, 0, 3)),
      mk("b", square(1, 0, 2)),
      mk("c", square(0, 1, 2)),
      mk("d", square(4, 0, 1)),
    ];
    const best = maxCardinalitySubset(cases);
    expect(best).not.toBeNull();
    expect(best!.included.map((i) => i.id).sort()).toEqual(["a", "b", "c"]);
  });

  it("spans all 12 people", () => {
    const cases = Array.from({ length: 12 }, (_, i) => mk(`p${i}`, square(i === 11 ? 60 : 0, 0)));
    const best = maxCardinalitySubset(cases);
    expect(best).not.toBeNull();
    expect(best!.included.length).toBe(11);
  });
});
