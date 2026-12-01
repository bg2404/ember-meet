import * as turf from "@turf/turf";
import type { IsoGeometry } from "./types";

/**
 * Pure N-way overlap math (Turf v7). No server-only imports so unit tests
 * can import this module directly.
 */

export function intersect(geometries: IsoGeometry[]): IsoGeometry | null {
  if (geometries.length === 0) return null;
  if (geometries.length === 1) return geometries[0]; // turf requires at least 2
  const fc = turf.featureCollection(geometries.map((g) => turf.feature(g, {})));
  const result = turf.intersect(fc) as GeoJSON.Feature | null;
  if (!result || !result.geometry) return null;
  if (result.geometry.type !== "Polygon" && result.geometry.type !== "MultiPolygon") return null;
  const geom = result.geometry as IsoGeometry;
  if (turf.area(geom) <= 0) return null;
  return geom;
}

export function combinations<T>(items: T[], k: number): T[][] {
  const out: T[][] = [];
  const rec = (start: number, acc: T[]) => {
    if (acc.length === k) {
      out.push([...acc]);
      return;
    }
    for (let i = start; i < items.length; i++) {
      acc.push(items[i]);
      rec(i + 1, acc);
      acc.pop();
    }
  };
  rec(0, []);
  return out;
}

/**
 * Maximum-cardinality subset with a non-empty intersection.
 * Among equal cardinalities, keeps the subset with the largest area.
 */
export function maxCardinalitySubset<T extends { geometry: IsoGeometry }>(
  items: T[],
): { included: T[]; geometry: IsoGeometry } | null {
  const n = items.length;
  for (let k = n - 1; k >= 2; k--) {
    let best: { included: T[]; geometry: IsoGeometry } | null = null;
    let bestArea = 0;
    for (const subset of combinations(items, k)) {
      const geom = intersect(subset.map((p) => p.geometry));
      if (!geom) continue;
      const area = turf.area(geom);
      if (area > bestArea) {
        bestArea = area;
        best = { included: subset, geometry: geom };
      }
    }
    if (best) return best;
  }
  return null;
}
