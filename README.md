# EmberMeet — Fair-Travel Group Meetup Finder powered by Muse Ember

Live: [https://ember-meet.vercel.app](https://ember-meet.vercel.app) ·
Inspect the live `muse-ember-1.0` token/cache/spend receipt: [https://ember-meet.vercel.app/?dev=1](https://ember-meet.vercel.app/?dev=1)

Built 100% with **Muse Code** (`muse-ember-1.0`) well under the $10 Meta Model API credit budget.

EmberMeet finds the one South Florida spot everyone can actually reach. Add 1–12 people with a travel mode and time budget, and EmberMeet draws real road-network isochrones, intersects them into a Fair Zone, searches Google Places inside it, and ranks venues with a two-stage `muse-ember-1.0` vision pipeline that optimises for the worst-off member first.

## Core capabilities

- **Multi-person travel-time reachability** — Valhalla parallel isochrones (2-concurrency queue, 300 ms stagger, in-flight dedupe, in-memory cache), Walk / Bike / Drive costings (`pedestrian` / `bicycle` / `auto`), 5–45 min budgets. Turf.js N-way Fair Zone intersection plus automatic max-cardinality partial overlap when no common area exists.
- **Presets** — 5 curated South Florida presets (`Date night`, `Mixed commute`, `Suburb brunch`, `North coast`, `South FL crew`) plus custom & AI-invented presets persisted in `localStorage`, with inline delete.
- **Server-only Google Places API (New)** — rectangle-restricted text search, South Florida–biased autocomplete (circle bias around Miami, `includedRegionCodes: ["US"]`), SSRF-safe photo proxy (strict `places/.../photos/...` name regex, Google-host redirect allowlist) with a 30-min byte cache, and exact Valhalla `/sources_to_targets` routed travel minutes (with distance pre-filter and empty-target guards).
- **Two-stage `muse-ember-1.0` vision & review pipeline**
  - Stage 1: 5-venue parallel batches at `minimal` reasoning, 512 px photos + review snippets, returning `matchedTags` per venue.
  - Stage 2: top-4 synthesis at `medium` reasoning, picking a single winner with backups.
  - Natural-language group planner (`/api/plan`) with `keep` / `replace` / `patch` edits and 1-click `Undo`.
  - Prefix-cached developer rubric (`prompt_cache_key`), disk/tmp response cache (identical payloads replay at $0), and a strict pre-call $10 spend cap (worst-case cost checked before every request).
- **Modern Google Maps–native UI** — Light / Dark / Satellite themes (POI-cleaned map, winner venue name pin, bottom-left Layers + Legend), icon-driven compact People & Vibe editor with removable must-have chips & bulk mode toggles, dynamic query-aware filter chips, full-bleed Detail Sheet (overlaid hero carousel, proportional fairness bars with per-person Directions links, circular action bar with 1-click Copy Invite, native avatar reviews), Saved venues, and a responsive 390 px mobile layout.

## Architecture

```
Browser (Next.js App Router, React 19, Tailwind v4)
  ├─ src/app/page.tsx          — UI shell: presets, People & Vibe editor, plan bar, results
  ├─ src/components/EmberMap.tsx   — Google Maps (raster): isochrone polygons, Fair Zone, venue pins
  ├─ src/components/DetailSheet.tsx — full-bleed venue detail sheet
  ├─ src/components/Receipt.tsx     — dev receipt pill (localhost / ?dev=1)
  └─ src/app/icon.svg               — custom SVG favicon (dark badge, reach rings, ember pin)

Server routes (Node.js runtime, force-dynamic)
  ├─ POST /api/isochrone     → src/lib/isochrone.ts + src/lib/geometry.ts
  ├─ POST /api/places        → src/lib/places.ts (Places search + filter + Valhalla matrix)
  ├─ GET  /api/autocomplete  → Places autocomplete (South Florida bias)
  ├─ GET  /api/place-photo   → SSRF-safe photo proxy
  ├─ GET  /api/place-details → Place details
  ├─ POST /api/analyze       → two-stage muse-ember-1.0 ranking (src/lib/rubric.ts + src/lib/llm.ts)
  ├─ POST /api/plan          → natural-language group planner
  └─ GET  /api/receipt       → muse-ember-1.0 token/cache/spend receipt

Libraries (pure, unit-tested where noted)
  ├─ src/lib/geometry.ts/.test.ts — Turf N-way intersection + max-cardinality subset (10 tests)
  ├─ src/lib/places.ts/.test.ts   — Places + Valhalla matrix + photo proxy (4 tests)
  ├─ src/lib/pricing.ts/.test.ts  — muse-ember-1.0 rates, $10 cap, 200K token guard (7 tests)
  ├─ src/lib/presets.ts/.test.ts  — curated presets (2 tests)
  ├─ src/lib/llm.ts               — server-only OpenAI-compatible client, $10 ledger, disk cache
  └─ src/lib/rubric.ts            — prefix-cached venue-ranking developer rubric
```

Flow: UI collects people → `POST /api/isochrone` (Valhalla per person → Turf intersection / partial overlap) → `POST /api/places` (Places search in bbox → point-in-polygon filter → Valhalla routed minutes) → `POST /api/analyze` (Stage 1 batches → Stage 2 synthesis) → winner, backups, and Fair Zone render on the map. Repeat analyses replay from disk/tmp cache at $0.

## Environment Variables

Copy `.env.example` to `.env.local` (gitignored) and fill in:

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Yes | Browser Google Maps JS key |
| `GOOGLE_MAPS_API_KEY` | Yes | Server-only Places (New) key |
| `MODEL_API_KEY` | Yes | Meta Model API key for `muse-ember-1.0` |
| `MODEL_API_BASE` | No | Default `https://api.meta.ai/v1` |
| `EMBER_MODEL` | No | Default `muse-ember-1.0` |

See [`.env.example`](.env.example).

## Local Dev / Test / Build

```sh
npm install
cp .env.example .env.local   # fill in the keys above
npm run dev                  # http://localhost:3000
```

```sh
npm test            # 23 Vitest unit tests (geometry, places, pricing, presets)
npm run typecheck   # tsc --noEmit
npm run build       # next build
npm run lint        # eslint
```

Verification gate: `npm run typecheck && npm test && npm run build`.

## Vercel deployment

- Production: [https://ember-meet.vercel.app](https://ember-meet.vercel.app)
- The repo deploys as a standard Next.js app (`vercel.json` carries only the schema marker; `next.config.ts` sets security headers). Set the Environment Variables above in the Vercel project settings.
- On Vercel the spend ledger and model cache fall back to `/tmp` (`.ember-cache`) with safe try/catch so a read-only filesystem never fails a request.
- Receipt: append `?dev=1` to inspect the live `muse-ember-1.0` token/cache/spend receipt, including per-call tokens, cache-hit %, savings vs an uncached high-effort baseline, the <200K tier check, and remaining balance against the $10 cap.

## Budget safety

- Every model call is checked against a persistent $10 ledger **before** the request is sent; disk cache makes repeat tests $0.
- Full app, tests, and QA were built with Muse Code (`muse-ember-1.0`) well under the $10 Meta Model API credit budget.
