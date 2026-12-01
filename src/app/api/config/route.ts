import { NextResponse } from "next/server";
import { FALLBACK_VENUES } from "@/lib/fallback-venues";
import { hasPlacesKey } from "@/lib/places";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Lightweight capability probe for the Settings popover. Returns booleans
// and a venue count only — never exposes any secret key material.
export async function GET() {
  return NextResponse.json({
    hasMetaKey: Boolean(process.env.MODEL_API_KEY?.trim()),
    hasPlacesKey: hasPlacesKey(),
    fallbackVenueCount: FALLBACK_VENUES.length,
  });
}
