import { NextRequest, NextResponse } from "next/server";
import { autocomplete } from "@/lib/places";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: { input?: unknown; sessionToken?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const input = typeof body.input === "string" ? body.input.trim() : "";
  if (input.length < 2) return NextResponse.json({ suggestions: [] });
  const sessionToken = typeof body.sessionToken === "string" ? body.sessionToken : undefined;
  try {
    const suggestions = await autocomplete(input, sessionToken);
    return NextResponse.json({ suggestions });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Autocomplete failed" },
      { status: 502 },
    );
  }
}
