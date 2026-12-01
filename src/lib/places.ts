import "server-only";
import * as turf from "@turf/turf";
import { FALLBACK_NEIGHBORHOODS, FALLBACK_VENUES } from "./fallback-venues";
import type { Costing, IsoGeometry } from "./types";

/** True when a server-side Google Places key is configured. */
export function hasPlacesKey(): boolean {
  return Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim());
}

// ---------------------------------------------------------------------------
// Server-only Google Places API (New) helpers. The key never leaves the server.
// ---------------------------------------------------------------------------

const PLACES_BASE = "https://places.googleapis.com/v1";
const VALHALLA_BASE = "https://valhalla1.openstreetmap.de";

// ---------------------------------------------------------------------------
// Small TTL caches (module-level, in-memory)
// ---------------------------------------------------------------------------

const SEARCH_CACHE_TTL_MS = 10 * 60 * 1000;
const MATRIX_CACHE_TTL_MS = 10 * 60 * 1000;
const PHOTO_BYTES_CACHE_TTL_MS = 30 * 60 * 1000;

interface TtlEntry<T> {
  exp: number;
  value: T;
}

const searchCache = new Map<string, TtlEntry<PlaceResult[]>>();
const matrixCache = new Map<string, TtlEntry<(number | null)[][]>>();

function ttlGet<T>(store: Map<string, TtlEntry<T>>, key: string): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (entry.exp <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return entry.value;
}

function ttlSet<T>(store: Map<string, TtlEntry<T>>, key: string, value: T, ttlMs: number): void {
  if (store.size >= 200) store.clear();
  store.set(key, { value, exp: Date.now() + ttlMs });
}

export interface VenueReview {
  author?: string;
  text: string;
  rating?: number;
}

export interface PlaceResult {
  placeId: string;
  name: string;
  formattedAddress?: string;
  lat: number;
  lng: number;
  rating?: number;
  userRatingCount?: number;
  types?: string[];
  photoName?: string;
  priceLevel?: string;
  reviews?: VenueReview[];
}

function apiKey(): string {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) throw new Error("GOOGLE_MAPS_API_KEY is not configured on the server");
  return key;
}

async function placesPost(path: string, fieldMask: string, body: unknown): Promise<unknown> {
  const res = await fetch(`${PLACES_BASE}/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey(),
      "X-Goog-FieldMask": fieldMask,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Places API ${path} failed (${res.status})`);
  }
  return res.json();
}

interface PlacesApiPlace {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  rating?: number;
  userRatingCount?: number;
  types?: string[];
  priceLevel?: string;
  location?: { latitude?: number; longitude?: number };
  photos?: { name?: string }[];
  reviews?: {
    authorAttribution?: { displayName?: string };
    text?: { text?: string };
    rating?: number;
  }[];
}

function toPlace(p: PlacesApiPlace): PlaceResult | null {
  const lat = p.location?.latitude;
  const lng = p.location?.longitude;
  if (!p.id || !lat || !lng || !p.displayName?.text) return null;
  return {
    placeId: p.id,
    name: p.displayName.text,
    formattedAddress: p.formattedAddress,
    lat,
    lng,
    rating: p.rating,
    userRatingCount: p.userRatingCount,
    types: p.types,
    priceLevel: p.priceLevel,
    photoName: p.photos?.[0]?.name,
    reviews: (p.reviews ?? [])
      .flatMap((r) =>
        r.text?.text
          ? [{ author: r.authorAttribution?.displayName, text: r.text.text, rating: r.rating }]
          : [],
      )
      .slice(0, 5),
  };
}

const PLACE_FIELDS =
  "places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.types,places.priceLevel,places.location,places.photos,places.reviews.authorAttribution,places.reviews.text,places.reviews.rating";

function keywordScore(textQuery: string, venue: (typeof FALLBACK_VENUES)[number]): number {
  const terms = textQuery.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (terms.length === 0) return 0;
  const haystack = [venue.name, venue.formattedAddress, ...venue.types].join(" ").toLowerCase();
  return terms.filter((t) => haystack.includes(t)).length;
}

/**
 * Zero-key fallback search: returns curated South Florida venues inside the
 * geometry bbox (or all fallback venues when none fall inside, so the
 * caller's strict `filterByPolygon` over the live Valhalla intersection
 * still decides), lightly sorted by keyword match against `textQuery`.
 * Real coordinates still flow to Valhalla `/sources_to_targets` and the
 * live `muse-ember-1.0` ranking downstream.
 */
function fallbackSearch(textQuery: string, geometry: IsoGeometry, maxResults: number): PlaceResult[] {
  const bbox = turf.bbox(geometry);
  const [minLng, minLat, maxLng, maxLat] = bbox;
  const inside = FALLBACK_VENUES.filter(
    (v) => v.lng >= minLng && v.lng <= maxLng && v.lat >= minLat && v.lat <= maxLat,
  );
  const pool = inside.length > 0 ? inside : FALLBACK_VENUES;
  return pool
    .map((v) => ({
      venue: v,
      result: {
        placeId: v.placeId,
        name: v.name,
        formattedAddress: v.formattedAddress,
        lat: v.lat,
        lng: v.lng,
        rating: v.rating,
        userRatingCount: v.userRatingCount,
        types: v.types,
        priceLevel: v.priceLevel,
        reviews: v.reviews,
      } as PlaceResult,
      score: keywordScore(textQuery, v),
    }))
    .sort((a, b) => b.score - a.score || (b.result.rating ?? 0) - (a.result.rating ?? 0))
    .slice(0, maxResults)
    .map((entry) => entry.result);
}

export interface SearchPlacesOptions {
  /** When true, use the curated fallback venues even if a Places key is set. */
  forceFallback?: boolean;
}

/** Text search restricted to the polygon bbox (10-min cache). */
export async function searchPlaces(
  textQuery: string,
  geometry: IsoGeometry,
  maxResults = 20,
  options?: SearchPlacesOptions | boolean,
): Promise<PlaceResult[]> {
  const forceFallback = typeof options === "boolean" ? options : Boolean(options?.forceFallback);
  if (forceFallback || !hasPlacesKey()) return fallbackSearch(textQuery, geometry, maxResults);
  const bbox = turf.bbox(geometry);
  const key = `search:${textQuery}|${bbox.map((n) => n.toFixed(4)).join(",")}|${maxResults}`;
  const hit = ttlGet(searchCache, key);
  if (hit) return hit;
  const data = (await placesPost("places:searchText", PLACE_FIELDS, {
    textQuery,
    locationRestriction: {
      rectangle: {
        low: { latitude: bbox[1], longitude: bbox[0] },
        high: { latitude: bbox[3], longitude: bbox[2] },
      },
    },
    maxResultCount: Math.min(maxResults, 60),
  })) as { places?: PlacesApiPlace[] };
  const result = (data.places ?? []).map(toPlace).filter((p): p is PlaceResult => p !== null);
  ttlSet(searchCache, key, result, SEARCH_CACHE_TTL_MS);
  return result;
}

/** Strict point-in-polygon filter. */
export function filterByPolygon(places: PlaceResult[], geometry: IsoGeometry): PlaceResult[] {
  return places.filter((p) =>
    turf.booleanPointInPolygon(turf.point([p.lng, p.lat]), geometry),
  );
}

// ---------------------------------------------------------------------------
// Valhalla sources_to_targets matrix (grouped by costing)
// ---------------------------------------------------------------------------

export interface PersonMinutes {
  personId: string;
  minutes: number | null;
}

/** One Valhalla matrix call (10-min cache). Sources = people, targets = places. */
async function matrixOnce(
  sources: { lat: number; lng: number }[],
  targets: { lat: number; lng: number }[],
  costing: Costing,
): Promise<(number | null)[][]> {
  const key = `matrix:${costing}|${JSON.stringify(sources)}|${JSON.stringify(targets)}`;
  const hit = ttlGet(matrixCache, key);
  if (hit) return hit;
  const res = await fetch(`${VALHALLA_BASE}/sources_to_targets`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "EmberMeet/0.1 (+https://embermeet.local)",
    },
    body: JSON.stringify({
      sources: sources.map((s) => ({ lat: s.lat, lon: s.lng })),
      targets: targets.map((t) => ({ lat: t.lat, lon: t.lng })),
      costing,
      units: "kilometers",
    }),
  });
  if (!res.ok) throw new Error(`Valhalla matrix failed (${res.status})`);
  const data = (await res.json()) as {
    sources_to_targets?: { time?: number }[][]; // time is in seconds
  };
  const result = sources.map((_, i) =>
    targets.map((_, j) => {
      const seconds = data.sources_to_targets?.[i]?.[j]?.time;
      return seconds != null ? seconds / 60 : null;
    }),
  );
  ttlSet(matrixCache, key, result, MATRIX_CACHE_TTL_MS);
  return result;
}

/**
 * Exact per-person routed minutes to each place. Groups people by costing
 * since Valhalla matrices are single-costing per request.
 */
export async function perPersonMinutes(
  people: { id: string; lat: number; lng: number; costing: Costing }[],
  places: PlaceResult[],
): Promise<Map<string, PersonMinutes[]>> {
  // Valhalla rejects empty targets/sources with a 400 — bail out early.
  if (places.length === 0 || people.length === 0) return new Map();
  const byCosting = new Map<Costing, { id: string; lat: number; lng: number; costing: Costing }[]>();
  for (const p of people) {
    const group = byCosting.get(p.costing) ?? [];
    group.push(p);
    byCosting.set(p.costing, group);
  }
  const minutesPerPlace = new Map<string, PersonMinutes[]>(
    places.map((pl) => [pl.placeId, people.map((p) => ({ personId: p.id, minutes: null }))]),
  );
  // One matrix call per costing, in parallel. Valhalla max-distance 400s are
  // neutralized twice: pre-filter people >200km from the venue centroid,
  // then catch any residual 400 and leave that group unrouted (minutes null).
  const centroid = turf.center(
    turf.featureCollection(places.map((pl) => turf.point([pl.lng, pl.lat]))),
  ).geometry.coordinates;
  const matrices = await Promise.all(
    [...byCosting.entries()].map(async ([costing, group]) => {
      const nearby = group.filter(
        (p) => turf.distance([p.lng, p.lat], centroid, { units: "kilometers" }) <= 200,
      );
      if (nearby.length === 0) return { group: [], matrix: [] as (number | null)[][] };
      let matrix: (number | null)[][] = nearby.map(() => places.map(() => null));
      try {
        matrix = await matrixOnce(nearby, places, costing);
      } catch {
        // leave nulls — never throw the 400 up to the UI
      }
      return { group: nearby, matrix };
    }),
  );
  for (const { group, matrix } of matrices) {
    group.forEach((person, i) => {
      places.forEach((place, j) => {
        const slot = minutesPerPlace.get(place.placeId)!.find((m) => m.personId === person.id)!;
        slot.minutes = matrix[i]?.[j] ?? null;
      });
    });
  }
  return minutesPerPlace;
}

// ---------------------------------------------------------------------------
// Autocomplete & details
// ---------------------------------------------------------------------------

export interface AutocompleteSuggestion {
  placeId: string;
  label: string;
  name: string;
}

export async function autocomplete(input: string, sessionToken?: string): Promise<AutocompleteSuggestion[]> {
  if (!hasPlacesKey()) {
    const needle = input.trim().toLowerCase();
    return FALLBACK_NEIGHBORHOODS.filter((n) => n.name.toLowerCase().includes(needle) || n.label.toLowerCase().includes(needle))
      .slice(0, 8)
      .map((n) => ({ placeId: n.placeId, label: n.label, name: n.name }));
  }
  const data = (await placesPost(
    "places:autocomplete",
    "suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat",
    {
      input,
      sessionToken,
      includedRegionCodes: ["US"],
      languageCode: "en",
      locationBias: { circle: { center: { latitude: 25.82, longitude: -80.19 }, radius: 50000 } },
    },
  )) as {
    suggestions?: {
      placePrediction?: {
        placeId?: string;
        text?: { text?: string };
        structuredFormat?: { mainText?: { text?: string } };
      };
    }[];
  };
  return (data.suggestions ?? [])
    .map((s) => {
      const pred = s.placePrediction;
      if (!pred?.placeId || !pred.text?.text) return null;
      return {
        placeId: pred.placeId,
        label: pred.text.text,
        name: pred.structuredFormat?.mainText?.text ?? pred.text.text,
      };
    })
    .filter((s): s is AutocompleteSuggestion => s !== null);
}

export async function placeDetails(
  placeId: string,
): Promise<{
  name: string;
  lat: number;
  lng: number;
  formattedAddress?: string;
  photoNames: string[];
} | null> {
  if (!hasPlacesKey()) {
    const loc = FALLBACK_NEIGHBORHOODS.find((n) => n.placeId === placeId);
    if (loc) {
      return { name: loc.name, lat: loc.lat, lng: loc.lng, formattedAddress: loc.label, photoNames: [] };
    }
    const venue = FALLBACK_VENUES.find((v) => v.placeId === placeId);
    if (venue) {
      return {
        name: venue.name,
        lat: venue.lat,
        lng: venue.lng,
        formattedAddress: venue.formattedAddress,
        photoNames: [],
      };
    }
    return null;
  }
  const res = await fetch(`${PLACES_BASE}/places/${encodeURIComponent(placeId)}`, {
    headers: {
      "X-Goog-Api-Key": apiKey(),
      "X-Goog-FieldMask": "displayName,formattedAddress,location,photos",
    },
  });
  if (!res.ok) throw new Error(`Place details failed (${res.status})`);
  const data = (await res.json()) as PlacesApiPlace;
  const name = data.displayName?.text;
  const lat = data.location?.latitude;
  const lng = data.location?.longitude;
  if (!name || !lat || !lng) return null;
  return {
    name,
    lat,
    lng,
    formattedAddress: data.formattedAddress,
    photoNames: (data.photos ?? []).map((p) => p.name).filter((n): n is string => Boolean(n)),
  };
}

// ---------------------------------------------------------------------------
// Photo media (SSRF-safe: strict name regex, Google-host redirect allowlist)
// ---------------------------------------------------------------------------

const PHOTO_NAME_RE = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

export function isValidPhotoName(name: string): boolean {
  return PHOTO_NAME_RE.test(name);
}

const ALLOWED_PHOTO_HOSTS = ["googleusercontent.com", "places.googleapis.com"];

// 30-min in-memory cache of fetched photo bytes (keeps repeat UI renders and
// cached re-runs from re-downloading over HTTP).
const photoBytesCache = new Map<string, TtlEntry<{ bytes: Buffer; contentType: string }>>();

export async function fetchPhoto(name: string, maxWidthPx: number, maxBytes: number): Promise<{ bytes: Buffer; contentType: string }> {
  if (!isValidPhotoName(name)) throw new Error("Invalid photo name");
  const cacheKey = `${name}|${maxWidthPx}|${maxBytes}`;
  const hit = ttlGet(photoBytesCache, cacheKey);
  if (hit) return hit;
  const url = `${PLACES_BASE}/${name}/media?maxWidthPx=${maxWidthPx}&maxHeightPx=${maxWidthPx}`;
  let res = await fetch(url, {
    headers: { "X-Goog-Api-Key": apiKey() },
    redirect: "manual",
  });
  if (res.status >= 300 && res.status < 400) {
    const location = res.headers.get("location");
    if (!location) throw new Error("Photo redirect missing location");
    const parsed = new URL(location);
    if (!ALLOWED_PHOTO_HOSTS.some((h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`))) {
      throw new Error("Photo redirect to unexpected host");
    }
    res = await fetch(location);
  }
  if (!res.ok) throw new Error(`Photo fetch failed (${res.status})`);
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.startsWith("image/")) throw new Error("Photo is not an image");
  const length = Number(res.headers.get("content-length") ?? "0");
  if (length > maxBytes) throw new Error("Photo exceeds size cap");
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > maxBytes) throw new Error("Photo exceeds size cap");
  const result = { bytes, contentType };
  ttlSet(photoBytesCache, cacheKey, result, PHOTO_BYTES_CACHE_TTL_MS);
  return result;
}
