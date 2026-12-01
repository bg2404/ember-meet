import * as turf from "@turf/turf";
import { intersect, maxCardinalitySubset } from "./geometry";
import type { IsoGeometry, OriginPolygon, PartialOverlap, Person } from "./types";

// ---------------------------------------------------------------------------
// Valhalla isochrone fetching: throttled + in-memory cache
// ---------------------------------------------------------------------------

const VALHALLA_URL = "https://valhalla1.openstreetmap.de/isochrone";
const MIN_INTERVAL_MS = 1200; // be polite to the public instance
const MAX_CACHE_ENTRIES = 200;

const cache = new Map<string, IsoGeometry>();
let lastRequestAt = 0;
let queue: Promise<unknown> = Promise.resolve();

async function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = MIN_INTERVAL_MS - (Date.now() - lastRequestAt);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    try {
      return await task();
    } finally {
      lastRequestAt = Date.now();
    }
  });
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function cacheKey(p: Person): string {
  return `${p.lat.toFixed(4)},${p.lng.toFixed(4)},${p.costing},${p.timeMinutes}`;
}

async function fetchIsochrone(p: Person): Promise<IsoGeometry> {
  const hit = cache.get(cacheKey(p));
  if (hit) return hit;

  const geometry = await throttled(async () => {
    const res = await fetch(VALHALLA_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "EmberMeet/0.1 (+https://embermeet.local)",
      },
      body: JSON.stringify({
        locations: [{ lat: p.lat, lon: p.lng }],
        costing: p.costing,
        contours: [{ time: p.timeMinutes }],
        polygons: true,
      }),
    });
    if (!res.ok) {
      throw new Error(`Valhalla isochrone failed (${res.status}) for ${p.label}`);
    }
    const data = (await res.json()) as GeoJSON.FeatureCollection;
    const feature = data.features?.[0];
    if (!feature || !feature.geometry) {
      throw new Error(`Valhalla returned no geometry for ${p.label}`);
    }
    if (feature.geometry.type !== "Polygon" && feature.geometry.type !== "MultiPolygon") {
      throw new Error(`Unexpected geometry type for ${p.label}`);
    }
    return feature.geometry as IsoGeometry;
  });

  if (cache.size >= MAX_CACHE_ENTRIES) cache.clear();
  cache.set(cacheKey(p), geometry);
  return geometry;
}

// N-way intersection and max-cardinality partial overlap live in ./geometry
// (shared with the unit tests).

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export interface IsochroneComputation {
  polygons: OriginPolygon[];
  intersection: IsoGeometry | null;
  intersectionAreaKm2: number | null;
  partial: PartialOverlap | null;
}

export async function computeIsochrone(people: Person[]): Promise<IsochroneComputation> {
  const polygons: OriginPolygon[] = [];
  for (const p of people) {
    const geometry = await fetchIsochrone(p);
    polygons.push({
      id: p.id,
      label: p.label,
      geometry,
      areaKm2: turf.area(geometry) / 1e6,
    });
  }

  const intersection = intersect(polygons.map((p) => p.geometry));
  if (intersection) {
    return {
      polygons,
      intersection,
      intersectionAreaKm2: turf.area(intersection) / 1e6,
      partial: null,
    };
  }

  let partial: PartialOverlap | null = null;
  if (polygons.length >= 2) {
    const best = maxCardinalitySubset(polygons);
    if (best) {
      const includedIds = new Set(best.included.map((p) => p.id));
      partial = {
        includedIds: [...includedIds],
        excludedIds: polygons.filter((p) => !includedIds.has(p.id)).map((p) => p.id),
        geometry: best.geometry,
        areaKm2: turf.area(best.geometry) / 1e6,
      };
    }
  }

  return { polygons, intersection: null, intersectionAreaKm2: null, partial };
}
