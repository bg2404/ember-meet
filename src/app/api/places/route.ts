import { NextRequest, NextResponse } from "next/server";
import {
  filterByPolygon,
  perPersonMinutes,
  searchPlaces,
} from "@/lib/places";
import type { Costing, IsoGeometry } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_COSTINGS: Costing[] = ["auto", "bicycle", "pedestrian"];

export interface VenueResult {
  placeId: string;
  name: string;
  formattedAddress?: string;
  lat: number;
  lng: number;
  rating?: number;
  userRatingCount?: number;
  types?: string[];
  priceLevel?: string;
  photoName?: string;
  reviews?: { author?: string; text: string; rating?: number }[];
  travelMinutes: { personId: string; label: string; minutes: number | null }[];
  withinAllLimits: boolean;
}

export async function POST(req: NextRequest) {
  let body: { geometry?: unknown; people?: unknown; query?: unknown; source?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const source = body.source === "showcase" || body.source === "live" ? body.source : undefined;

  const geometry = body.geometry as IsoGeometry | undefined;
  const people = body.people as {
    id: string; label: string; name?: string; lat: number; lng: number; costing: Costing; timeMinutes: number;
  }[] | undefined;
  const query = typeof body.query === "string" && body.query.trim() ? body.query : "restaurants cafes bars";

  if (
    !geometry || (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon") ||
    !Array.isArray(people) || people.length < 1 || people.length > 12
  ) {
    return NextResponse.json(
      { error: "Provide a reachability geometry and 1–12 people" },
      { status: 400 },
    );
  }
  for (const p of people) {
    if (
      typeof p.label !== "string" ||
      !Number.isFinite(p.lat) || !Number.isFinite(p.lng) ||
      !VALID_COSTINGS.includes(p.costing) ||
      !Number.isFinite(p.timeMinutes)
    ) {
      return NextResponse.json({ error: `Person ${p.label ?? "?"} is invalid` }, { status: 400 });
    }
  }

  try {
    const found = await searchPlaces(query, geometry, 20, { forceFallback: source === "showcase" });
    const inside = filterByPolygon(found, geometry);
    const minutes = await perPersonMinutes(people, inside);
    const venues: VenueResult[] = inside.map((place) => {
      const travelMinutes = (minutes.get(place.placeId) ?? []).map((m) => ({
        personId: m.personId,
        // Friends' first names reach Muse Ember verbatim for its briefs.
        label: people.find((p) => p.id === m.personId)?.name || people.find((p) => p.id === m.personId)?.label || m.personId,
        minutes: m.minutes,
      }));
      const limitById = new Map(people.map((p) => [p.id, p.timeMinutes]));
      const withinAllLimits = travelMinutes.every(
        (t) => t.minutes != null && t.minutes <= (limitById.get(t.personId) ?? 0),
      );
      return { ...place, travelMinutes, withinAllLimits };
    });
    return NextResponse.json({ venues, searched: found.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Places search failed" },
      { status: 502 },
    );
  }
}
