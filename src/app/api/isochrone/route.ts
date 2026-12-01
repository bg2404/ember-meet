import { NextRequest, NextResponse } from "next/server";
import { computeIsochrone } from "@/lib/isochrone";
import type { Costing, Person } from "@/lib/types";

const VALID_COSTINGS: Costing[] = ["auto", "bicycle", "pedestrian"];

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const origins = (body as { origins?: unknown })?.origins;
  if (!Array.isArray(origins) || origins.length < 1 || origins.length > 12) {
    return NextResponse.json(
      { error: "Provide 1–12 origins" },
      { status: 400 },
    );
  }

  const people: Person[] = [];
  for (let i = 0; i < origins.length; i++) {
    const o = origins[i] as Record<string, unknown>;
    const lat = Number(o.lat);
    const lng = Number(o.lng);
    const timeMinutes = Number(o.timeMinutes);
    const costing = o.costing as Costing;
    if (
      typeof o.label !== "string" ||
      o.label.trim() === "" ||
      !Number.isFinite(lat) || lat < -90 || lat > 90 ||
      !Number.isFinite(lng) || lng < -180 || lng > 180 ||
      !Number.isFinite(timeMinutes) || timeMinutes < 1 || timeMinutes > 120 ||
      !VALID_COSTINGS.includes(costing)
    ) {
      return NextResponse.json(
        { error: `Origin #${i + 1} is invalid (label, lat, lng, costing, timeMinutes)` },
        { status: 400 },
      );
    }
    people.push({
      id: typeof o.id === "string" ? o.id : `origin-${i}`,
      label: o.label,
      lat,
      lng,
      costing,
      timeMinutes,
    });
  }

  try {
    const result = await computeIsochrone(people);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Isochrone computation failed" },
      { status: 502 },
    );
  }
}
