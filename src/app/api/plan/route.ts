import { NextRequest, NextResponse } from "next/server";
import { chatJson } from "@/lib/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export interface PlanPerson {
  label: string;
  /** Optional first name (e.g. "Lucia") to match natural-language requests. */
  name?: string;
  lat: number;
  lng: number;
  costing: string;
  timeMinutes: number;
}

export type PlanChange =
  | { op: "add"; person: PlanPerson }
  | { op: "update"; id: string; fields: Partial<PlanPerson> }
  | { op: "remove"; id: string };

export interface PlanResult {
  action: "keep" | "replace" | "patch";
  summary: string;
  people?: PlanPerson[] | null;
  changes?: PlanChange[] | null;
  vibe?: string | null;
}

const SYSTEM_PROMPT = `You are the EmberMeet meetup planner for a South Florida friend group. You turn natural-language requests into structured edits to the group's people list.

Reply with strict JSON only, in exactly this shape:
{"action":"keep","summary":"one short sentence","people":null,"changes":null,"vibe":null}

Rules:
- People carry an optional first name (e.g. Lucia). Match natural requests by name ("move Lucia to 30 min", "add Raul in Brickell") and preserve names in add/replace results.
- action "keep": the message asks a question, is a greeting, or needs no change. summary explains.
- action "replace": the message defines a whole new group (names/places/modes/times). people = the complete new list, each {label, name, lat, lng, costing, timeMinutes}. costing is one of "auto","bicycle","pedestrian". Use your knowledge of Greater Miami & South Florida place coordinates. timeMinutes 5-60.
- action "patch": small edits to the existing group. changes = list of {"op":"add","person":{...}} / {"op":"update","id":"<existing id>","fields":{...}} / {"op":"remove","id":"<existing id>"}.
- vibe: if the message states a mood (date night, casual, loud, cheap, upscale), include it as vibe string; otherwise null.
- Never invent people not mentioned. When the message is ambiguous, prefer keep and say so in summary.
- Coordinates: use accurate Greater Miami / South Florida coordinates for named places.`;

export async function POST(req: NextRequest) {
  let body: { message?: unknown; people?: unknown; vibe?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return NextResponse.json({ error: "message is required" }, { status: 400 });
  const apiKeyOverride = req.headers.get("x-meta-api-key")?.trim() || undefined;

  const user = [
    `Existing people: ${JSON.stringify(body.people ?? [])}`,
    body.vibe ? `Current vibe: ${String(body.vibe)}` : "",
    `Request: ${message}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const result = await chatJson<PlanResult>({
      route: "/api/plan",
      system: SYSTEM_PROMPT,
      user,
      reasoningEffort: "minimal",
      promptCacheKey: "ember-plan-v1",
      cacheKeyPayload: { message, people: body.people ?? [] },
      apiKeyOverride,
    });
    return NextResponse.json({ ...result.data, costUsd: result.costUsd, cached: result.cached });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Planner failed" },
      { status: 502 },
    );
  }
}
