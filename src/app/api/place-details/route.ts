import { NextRequest, NextResponse } from "next/server";
import { placeDetails } from "@/lib/places";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: { placeId?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (typeof body.placeId !== "string" || body.placeId.length === 0) {
    return NextResponse.json({ error: "placeId is required" }, { status: 400 });
  }
  try {
    const details = await placeDetails(body.placeId);
    if (!details) return NextResponse.json({ error: "Place not found" }, { status: 404 });
    return NextResponse.json(details);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Place details failed" },
      { status: 502 },
    );
  }
}
