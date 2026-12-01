import * as turf from "@turf/turf";
import { intersect, maxCardinalitySubset } from "./geometry";
import type { IsoGeometry, OriginPolygon, PartialOverlap, Person } from "./types";

// ---------------------------------------------------------------------------
// Valhalla isochrone fetching: 2-concurrency queue, 300ms stagger,
// in-flight deduplication, in-memory cache
// ---------------------------------------------------------------------------

const VALHALLA_URL = "https://valhalla1.openstreetmap.de/isochrone";
const MAX_CONCURRENCY = 2;
const STAGGER_MS = 300; // minimum gap between request starts (polite to the public instance)
const MAX_CACHE_ENTRIES = 200;

const cache = new Map<string, IsoGeometry>();
const inflight = new Map<string, Promise<IsoGeometry>>();
let active = 0;
let lastStartAt = 0;
const waiters: (() => void)[] = [];

async function runSlot(task: () => Promise<IsoGeometry>): Promise<IsoGeometry> {
  if (active >= MAX_CONCURRENCY) {
    await new Promise<void>((resolve) => waiters.push(resolve));
  }
  const wait = STAGGER_MS - (Date.now() - lastStartAt);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  active++;
  lastStartAt = Date.now();
  try {
    return await task();
  } finally {
    active--;
    const next = waiters.shift();
    if (next) next();
  }
}

function cacheKey(p: Person): string {
  return `${p.lat.toFixed(4)},${p.lng.toFixed(4)},${p.costing},${p.timeMinutes}`;
}

async function fetchIsochrone(p: Person): Promise<IsoGeometry> {
  const key = cacheKey(p);
  const hit = cache.get(key);
  if (hit) return hit;
  const flying = inflight.get(key);
  if (flying) return flying; // share the in-flight request

  const promise = runSlot(async () => {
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
        // Smooth contours from noisy street networks: faster Valhalla
        // responses and fewer vertices for Turf intersection.
        denoise: 0.3,
        generalize: 35,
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
  }).then((geometry) => {
    if (cache.size >= MAX_CACHE_ENTRIES) cache.clear();
    cache.set(key, geometry);
    return geometry;
  });

  inflight.set(key, promise);
  const cleanup = () => {
    if (inflight.get(key) === promise) inflight.delete(key);
  };
  promise.then(cleanup, cleanup);
  return promise;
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
  const polygons: OriginPolygon[] = await Promise.all(
    people.map(async (p) => {
      const geometry = await fetchIsochrone(p);
      return {
        id: p.id,
        label: p.label,
        geometry,
        areaKm2: turf.area(geometry) / 1e6,
      };
    }),
  );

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
