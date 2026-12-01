import { NextResponse } from "next/server";
import { receipt } from "@/lib/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(receipt());
}
