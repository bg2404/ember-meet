import { NextRequest, NextResponse } from "next/server";
import { chatJson, isChatCached, spendStatus, type ChatOptions } from "@/lib/llm";
import { STAGE1_BATCH_SIZE, STAGE2_FINALIST_COUNT, VENUE_RUBRIC } from "@/lib/rubric";
import { fetchPhoto } from "@/lib/places";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export interface AnalyzeVenue {
  placeId: string;
  name: string;
  types?: string[];
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  photoName?: string;
  reviews?: { text: string }[];
  travelMinutes: { personId: string; label: string; minutes: number | null }[];
}

interface BatchScore {
  placeId: string;
  score: number;
  equity: number;
  quality: number;
  photo: number;
  vibe: number;
  price: number;
  oneLine: string;
  matchedTags: string[];
}

const STAGE1_SYSTEM = `You are a Stage 1 venue batch scorer for EmberMeet. Score the 5 venues in the user message with the developer rubric. Output strict JSON only: {"scores":[...]} in the same order.`;

const STAGE2_SYSTEM = `You are the Stage 2 EmberMeet synthesiser. From the user message, pick the single best venue of the 4 finalists using the developer rubric and return strict JSON only: {"winner":{...},"backups":[...],"summary":"..."}. Backups sorted by descending score.`;

function venueText(v: AnalyzeVenue): string {
  const worst = v.travelMinutes
    .filter((t) => t.minutes != null)
    .sort((a, b) => (b.minutes ?? 0) - (a.minutes ?? 0))[0];
  const reviewSnippets = (v.reviews ?? [])
    .slice(0, 2)
    .map((r) => r.text?.trim().slice(0, 120))
    .filter(Boolean);
  return [
    `placeId=${v.placeId} name="${v.name}"`,
    `types=${v.types?.join(",") ?? "unknown"} priceLevel=${v.priceLevel ?? "unknown"}`,
    `rating=${v.rating ?? "unknown"} reviews=${v.userRatingCount ?? "unknown"}`,
    `travelMinutes=${v.travelMinutes.map((t) => `${t.label}:${t.minutes ?? "none"}`).join(", ")}`,
    worst ? `worstTrip=${worst.label} ${worst.minutes}min` : "no travel data",
    reviewSnippets.length > 0 ? `reviewSnippets=${reviewSnippets.join(" // ")}` : null,
  ]
    .filter(Boolean)
    .join(" | ");
}

async function photoBase64(v: AnalyzeVenue): Promise<string | null> {
  if (!v.photoName) return null;
  try {
    const { bytes } = await fetchPhoto(v.photoName, 512, 2 * 1024 * 1024);
    return bytes.toString("base64");
  } catch {
    return null;
  }
}

function batches<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export async function POST(req: NextRequest) {
  let body: { venues?: unknown; vibe?: unknown; mustHaves?: unknown; useVision?: unknown; useCache?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const apiKeyOverride = req.headers.get("x-meta-api-key")?.trim() || undefined;
  const useVision = body.useVision === false ? false : true;
  const useCache = body.useCache === false ? false : true;
  const bypassCache = useCache === false;
  const venues = body.venues as AnalyzeVenue[] | undefined;
  const vibe = typeof body.vibe === "string" ? body.vibe : undefined;
  const mustHaves = Array.isArray(body.mustHaves)
    ? (body.mustHaves as unknown[]).filter((t): t is string => typeof t === "string" && t.trim().length > 0)
    : undefined;
  if (!Array.isArray(venues) || venues.length === 0 || venues.length > 40) {
    return NextResponse.json({ error: "Provide 1–40 venues to rank" }, { status: 400 });
  }
  for (const v of venues) {
    if (typeof v.placeId !== "string" || typeof v.name !== "string" || !Array.isArray(v.travelMinutes)) {
      return NextResponse.json({ error: "Each venue needs placeId, name, travelMinutes" }, { status: 400 });
    }
  }

  const spend = spendStatus();
  if (spend.spentUsd >= spend.capUsd) {
    return NextResponse.json(
      { error: `Spend cap reached ($${spend.spentUsd.toFixed(2)} of $${spend.capUsd})` },
      { status: 429 },
    );
  }

  const venueBatches = batches(venues, STAGE1_BATCH_SIZE);

  const batchOptions = (batch: AnalyzeVenue[]): ChatOptions => ({
    route: "/api/analyze:stage1",
    developer: VENUE_RUBRIC,
    system: STAGE1_SYSTEM,
    user: [
      vibe ? `vibe=${vibe}` : "vibe=(none)",
      mustHaves && mustHaves.length > 0 ? `mustHaves=${mustHaves.join(", ")}` : "mustHaves=(none)",
      ...batch.map((v, j) => `${j + 1}. ${venueText(v)}`),
    ].join("\n"),
    reasoningEffort: "minimal",
    promptCacheKey: "ember-triage-v1",
    cacheKeyPayload: { batch: batch.map((v) => v.placeId), vibe, mustHaves, useVision },
    maxTokens: 2048,
    apiKeyOverride,
    bypassCache,
  });

  // Download photos only for batches that will actually pay for a model
  // call — fully cached requests stay at ~$0 and finish in milliseconds.
  // Skipped entirely when useVision is false (text-only scoring).
  const photos = new Map<string, string>();
  const batchesNeedingPhotos: AnalyzeVenue[] = [];
  if (useVision) {
    for (const batch of venueBatches) {
      if (!(await isChatCached(batchOptions(batch)))) batchesNeedingPhotos.push(...batch);
    }
  }
  await Promise.all(
    batchesNeedingPhotos.map(async (v) => {
      const img = await photoBase64(v);
      if (img) photos.set(v.placeId, img);
    }),
  );

  const runBatch = async (batch: AnalyzeVenue[], i: number) => {
    const result = await chatJson<{ scores: BatchScore[] }>({
      ...batchOptions(batch),
      imagesBase64: useVision
        ? batch.map((v) => photos.get(v.placeId)).filter((x): x is string => Boolean(x))
        : undefined,
    });
    return {
      scores: result.data.scores ?? [],
      costUsd: result.costUsd,
      cached: result.cached,
      batch: i,
      usage: result.usage,
    };
  };

  try {
    // Stage 1: 5-place batches at minimal effort, photos in user role. Batch 1
    // runs first and primes the shared developer-prefix cache so the
    // remaining batches hit it in parallel.
    const venueBatches = batches(venues, STAGE1_BATCH_SIZE);
    const stage1: Awaited<ReturnType<typeof runBatch>>[] = [];
    if (venueBatches.length > 0) {
      stage1.push(await runBatch(venueBatches[0], 0));
      stage1.push(...(await Promise.all(venueBatches.slice(1).map((batch, i) => runBatch(batch, i + 1)))));
    }
    const allScores = stage1.flatMap((s) =>
      s.scores.map((sc) => ({ ...sc, matchedTags: Array.isArray(sc.matchedTags) ? sc.matchedTags : [] })),
    );
    const byId = new Map(venues.map((v) => [v.placeId, v]));
    const ranked = [...allScores]
      .sort((a, b) => b.score - a.score)
      .filter((s) => byId.has(s.placeId));
    const finalists = ranked.slice(0, STAGE2_FINALIST_COUNT);

    // Stage 2: medium-effort synthesis on the top 4 only.
    const stage2 = await chatJson<{
      winner: { placeId: string; name: string; score: number; why: string };
      backups: { placeId: string; name: string; score: number; why: string }[];
      summary: string;
    }>({
      route: "/api/analyze:stage2",
      developer: VENUE_RUBRIC,
      system: STAGE2_SYSTEM,
      user: [
        vibe ? `vibe=${vibe}` : "vibe=(none)",
        "Stage 1 scores (placeId: score, oneLine):",
        ...ranked.map((s) => `${s.placeId}: ${s.score} — ${s.oneLine}`),
        "Finalists (Stage 1 visual notes included in the scores above):",
        ...finalists.map((s) => {
          const v = byId.get(s.placeId)!;
          return `${s.placeId} ${venueText(v)}`;
        }),
      ].join("\n"),
      // Stage 2 reads Stage 1's visual notes; photos are not re-sent.
      reasoningEffort: "medium",
      promptCacheKey: "ember-triage-v1",
      cacheKeyPayload: { finalists: finalists.map((s) => s.placeId), vibe, useVision },
      maxTokens: 3500,
      apiKeyOverride,
      bypassCache,
    });

    const totalCost = +(stage1.reduce((a, s) => a + s.costUsd, 0) + stage2.costUsd).toFixed(6);
    return NextResponse.json({
      winner: stage2.data.winner,
      backups: stage2.data.backups ?? [],
      summary: stage2.data.summary,
      stage1Scores: ranked,
      calls: [
        ...stage1.map((s) => ({
          route: "/api/analyze:stage1",
          promptTokens: s.usage.promptTokens,
          completionTokens: s.usage.completionTokens,
          cachedInputTokens: s.usage.cachedInputTokens,
          costUsd: s.costUsd,
        })),
        {
          route: "/api/analyze:stage2",
          promptTokens: stage2.usage.promptTokens,
          completionTokens: stage2.usage.completionTokens,
          cachedInputTokens: stage2.usage.cachedInputTokens,
          costUsd: stage2.costUsd,
        },
      ],
      costUsd: totalCost,
      spend: spendStatus(),
      cached: stage1.every((s) => s.cached) && stage2.cached,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Ranking failed" },
      { status: 502 },
    );
  }
}
