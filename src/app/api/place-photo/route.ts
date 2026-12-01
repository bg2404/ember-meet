import { NextRequest, NextResponse } from "next/server";
import { fetchPhoto, isValidPhotoName } from "@/lib/places";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_WIDTH_PX = 1024;
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB hard cap

/** SSRF-safe photo proxy: validates the Google Places photo name strictly. */
export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get("name") ?? "";
  const width = Number(req.nextUrl.searchParams.get("w") ?? "512");
  if (!isValidPhotoName(name)) {
    return NextResponse.json({ error: "Invalid photo name" }, { status: 400 });
  }
  if (!Number.isFinite(width) || width < 1 || width > MAX_WIDTH_PX) {
    return NextResponse.json({ error: `Width must be 1–${MAX_WIDTH_PX}` }, { status: 400 });
  }
  try {
    const { bytes, contentType } = await fetchPhoto(name, Math.round(width), MAX_BYTES);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, immutable",
        "Content-Length": String(bytes.length),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Photo fetch failed";
    const status = message.includes("exceeds size cap") ? 413 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
