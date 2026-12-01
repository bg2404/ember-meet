# EmberMeet

AI-first N-person (1–12) road-network reachability & place-discovery app for
Greater Miami & South Florida. Tell Muse Ember your group — or just type a
plan in plain English — and it finds the one spot everyone can actually get
to, then ranks the best venues there with photos and honest travel times.

Built end-to-end (ideation, code, tests, QA) in **Muse Code with
muse-ember-1.0**, keeping total model spend inside a hard **$10 cap** — the
live receipt (localhost / `?dev=1`) shows $0.02 of $10 used in development
verification.

## How it works

1. **Reachability** — real street-network isochrones from Valhalla
   (throttled + cached), exact N-way Turf.js v7 intersection, plus
   maximum-cardinality partial overlap when no common area exists.
2. **Places** — Google Places API (New) text search, filtered strictly by
   Turf point-in-polygon, with exact per-person routed minutes from a
   Valhalla `sources_to_targets` matrix so times match the isochrone math.
3. **Ranking** — 3-stage multimodal ranker on muse-ember-1.0: a 5,989-char
   developer rubric (prefix-cached, $0.004/1M), parallel 5-place minimal
   batches with 512px photos, and medium-effort synthesis on the top 4.
   Repeated analyses replay from a local disk cache at $0.
4. **Planner** — natural language → structured edits (keep / replace /
   patch) with 1-click Undo.

## Run locally

```sh
npm install
cp .env.example .env.local   # or set the keys below
npm run dev                  # http://localhost:3000
```

Required env (`.env.local`, gitignored):

- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` — browser Google Maps JS key
- `GOOGLE_MAPS_API_KEY` — server-only Places (New) key
- `MODEL_API_KEY` — Meta API key for muse-ember-1.0
- `MODEL_API_BASE` (default `https://api.meta.ai/v1`), `EMBER_MODEL`
  (default `muse-ember-1.0`)

## Quality gates

```sh
npm run typecheck && npm test && npm run build
```

## Budget safety

- Every model call is checked against a persistent `$10` ledger
  **before** the request is sent; disk cache makes repeat tests $0.
- Stalk the running total any time via the floating receipt pill on
  localhost or `?dev=1` (per-call tokens, cache-hit %, savings vs an
  uncached high-effort baseline, <200K tier check, remaining balance).
- On Vercel, ledger/cache fall back to `/tmp` with safe try/catch so
  read-only filesystems never fail a request.
