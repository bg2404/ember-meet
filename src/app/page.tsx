"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EmberMap, type MapMode } from "@/components/EmberMap";
import { PersonAutocomplete } from "@/components/PersonAutocomplete";
import { PRESETS, presetToPeople, personId } from "@/lib/presets";
import type { Costing, IsochroneResponse, Person } from "@/lib/types";
import type { VenueResult } from "@/app/api/places/route";
import type { PlanChange, PlanPerson, PlanResult } from "@/app/api/plan/route";

const COSTING_LABELS: { value: Costing; label: string }[] = [
  { value: "auto", label: "Drive" },
  { value: "bicycle", label: "Bike" },
  { value: "pedestrian", label: "Walk" },
];

interface Snapshot {
  people: Person[];
  vibe: string;
  label: string;
}

export default function Page() {
  const [people, setPeople] = useState<Person[]>(() => presetToPeople(PRESETS[0]));
  const [activePreset, setActivePreset] = useState<string>(PRESETS[0].id);
  const [mode, setMode] = useState<MapMode>("light");
  const [result, setResult] = useState<IsochroneResponse | null>(null);
  const [showPartial, setShowPartial] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("restaurants cafes bars");
  const [vibe, setVibe] = useState("");
  const [venues, setVenues] = useState<VenueResult[] | null>(null);
  const [venuesLoading, setVenuesLoading] = useState(false);
  const [planInput, setPlanInput] = useState("");
  const [planMessage, setPlanMessage] = useState<string | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [undoStack, setUndoStack] = useState<Snapshot[]>([]);
  const [analyzeResult, setAnalyzeResult] = useState<{
    winner: { name: string; score: number; why: string };
    backups: { name: string; score: number; why: string }[];
    summary: string;
    costUsd: number;
  } | null>(null);
  const [analyzeLoading, setAnalyzeLoading] = useState(false);
  const mountedRef = useRef(false);

  const activeGeometry = result?.intersection ?? (showPartial && result?.partial ? result.partial.geometry : null);

  const runReachability = useCallback(async (current: Person[]) => {
    setLoading(true);
    setError(null);
    setShowPartial(false);
    setVenues(null);
    setAnalyzeResult(null);
    try {
      const res = await fetch("/api/isochrone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origins: current }),
      });
      const data = (await res.json()) as IsochroneResponse & { error?: string };
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-run reachability on first load.
  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    void runReachability(people);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updatePerson = (id: string, patch: Partial<Person>) => {
    setPeople((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    setActivePreset("");
    setResult(null);
  };

  const removePerson = (id: string) => {
    setPeople((ps) => ps.filter((p) => p.id !== id));
    setResult(null);
  };

  const addPerson = () => {
    if (people.length >= 12) return;
    setPeople((ps) => [
      ...ps,
      { id: personId(ps.length), label: `Person ${ps.length + 1}`, lat: 25.82, lng: -80.19, costing: "auto" as Costing, timeMinutes: 20 },
    ]);
    setResult(null);
  };

  const applyPreset = (presetId: string) => {
    const preset = PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const next = presetToPeople(preset);
    setPeople(next);
    setActivePreset(presetId);
    void runReachability(next);
  };

  const applyPlan = (plan: PlanResult, label: string): Person[] => {
    setUndoStack((stack) => [...stack, { people, vibe, label }]);
    const value = plan as PlanResult & { people?: PlanPerson[] | null; changes?: PlanChange[] | null };
    let next = people;
    if (plan.action === "replace" && Array.isArray(value.people)) {
      next = value.people.map((p, i) => ({
        id: personId(i),
        label: p.label,
        lat: p.lat,
        lng: p.lng,
        costing: p.costing as Costing,
        timeMinutes: p.timeMinutes,
      }));
      setPeople(next);
      setActivePreset("");
    } else if (plan.action === "patch" && Array.isArray(value.changes)) {
      next = [...people];
      for (const change of value.changes!) {
        if (change.op === "add") {
          next = [...next, {
            id: personId(next.length),
            label: change.person.label,
            lat: change.person.lat,
            lng: change.person.lng,
            costing: change.person.costing as Costing,
            timeMinutes: change.person.timeMinutes,
          }];
        } else if (change.op === "update") {
          next = next.map((p) => (p.id === change.id ? { ...p, ...change.fields, costing: (change.fields.costing as Costing) ?? p.costing } : p));
        } else if (change.op === "remove") {
          next = next.filter((p) => p.id !== change.id);
        }
      }
      next = next.slice(0, 12);
      setPeople(next);
      setActivePreset("");
    }
    if (plan.vibe) setVibe(plan.vibe);
    return next;
  };

  const submitPlan = async () => {
    const message = planInput.trim();
    if (!message) return;
    setPlanLoading(true);
    setPlanMessage(null);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, people, vibe: vibe || undefined }),
      });
      const data = (await res.json()) as PlanResult & { error?: string };
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
      setPlanMessage(data.summary);
      if (data.action !== "keep") {
        const next = applyPlan(data, `Plan: ${message}`);
        setPlanInput("");
        void runReachability(next);
      }
    } catch (err) {
      setPlanMessage(err instanceof Error ? err.message : "Planner failed");
    } finally {
      setPlanLoading(false);
    }
  };

  const undoPlan = () => {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    setUndoStack((stack) => stack.slice(0, -1));
    setPeople(last.people);
    setVibe(last.vibe);
    setActivePreset("");
    void runReachability(last.people);
    setPlanMessage(`Undone: ${last.label}`);
  };

  const findPlaces = async () => {
    if (!activeGeometry) return;
    setVenuesLoading(true);
    setAnalyzeResult(null);
    try {
      const res = await fetch("/api/places", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ geometry: activeGeometry, people, query }),
      });
      const data = (await res.json()) as { venues?: VenueResult[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
      setVenues(data.venues ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Places search failed");
    } finally {
      setVenuesLoading(false);
    }
  };

  const analyze = async () => {
    if (!venues?.length) return;
    setAnalyzeLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ venues, vibe: vibe || undefined }),
      });
      const data = (await res.json()) as {
        winner?: { name: string; score: number; why: string };
        backups?: { name: string; score: number; why: string }[];
        summary?: string;
        costUsd?: number;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
      setAnalyzeResult({
        winner: data.winner!,
        backups: data.backups ?? [],
        summary: data.summary ?? "",
        costUsd: data.costUsd ?? 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI ranking failed");
    } finally {
      setAnalyzeLoading(false);
    }
  };

  const partialShown = useMemo(
    () => (showPartial && result?.partial ? result.partial.geometry : null),
    [showPartial, result],
  );

  const labelOf = (id: string) => people.find((p) => p.id === id)?.label ?? id;

  return (
    <div className="flex h-screen w-screen flex-col bg-neutral-100 text-neutral-900">
      <header className="flex items-center justify-between gap-4 border-b border-neutral-200 bg-white px-4 py-2">
        <div className="flex items-baseline gap-3">
          <h1 className="text-lg font-bold tracking-tight">EmberMeet</h1>
          <span className="text-xs text-neutral-500">N-person reachability · South Florida</span>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-neutral-100 p-1" role="tablist" aria-label="Map layer">
          {(["light", "dark", "satellite"] as MapMode[]).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition ${
                mode === m ? "bg-neutral-900 text-white" : "text-neutral-600 hover:text-neutral-900"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="flex w-96 shrink-0 flex-col gap-4 overflow-y-auto border-r border-neutral-200 bg-white p-4">
          <section>
            <h2 className="mb-2 text-xs font-semibold tracking-wider text-neutral-500 uppercase">Presets</h2>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => applyPreset(preset.id)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    activePreset === preset.id
                      ? "border-neutral-900 bg-neutral-900 text-white"
                      : "border-neutral-300 text-neutral-700 hover:border-neutral-500"
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-lg bg-neutral-50 p-3">
            <h2 className="mb-2 text-xs font-semibold tracking-wider text-neutral-500 uppercase">Plan with AI</h2>
            <div className="flex gap-1.5">
              <input
                value={planInput}
                onChange={(e) => setPlanInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void submitPlan()}
                placeholder='e.g. "add Sofia from Doral, 30 min drive"'
                className="min-w-0 flex-1 rounded border border-neutral-300 bg-white px-2 py-1.5 text-sm"
              />
              <button
                onClick={() => void submitPlan()}
                disabled={planLoading || !planInput.trim()}
                className="rounded-full bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                {planLoading ? "…" : "Apply"}
              </button>
            </div>
            {planMessage && <p className="mt-2 text-xs text-neutral-600">{planMessage}</p>}
            {undoStack.length > 0 && (
              <button onClick={undoPlan} className="mt-1.5 text-xs font-medium text-orange-700 underline">
                Undo ({undoStack[undoStack.length - 1].label})
              </button>
            )}
            <label className="mt-2 block text-[11px] text-neutral-500">
              Vibe
              <input
                value={vibe}
                onChange={(e) => setVibe(e.target.value)}
                placeholder="date night, casual, loud…"
                className="mt-0.5 w-full rounded border border-neutral-300 bg-white px-2 py-1 text-sm"
              />
            </label>
          </section>

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                People ({people.length}/12)
              </h2>
              <button
                onClick={addPerson}
                disabled={people.length >= 12}
                className="text-xs font-medium text-neutral-700 underline disabled:no-underline disabled:opacity-40"
              >
                + Add person
              </button>
            </div>
            {people.map((person) => (
              <div key={person.id} className="rounded-lg border border-neutral-200 p-2.5">
                <div className="flex items-center gap-2">
                  <PersonAutocomplete
                    label={person.label}
                    onSelect={(details) => updatePerson(person.id, details)}
                  />
                  <button
                    onClick={() => removePerson(person.id)}
                    className="text-xs text-neutral-400 hover:text-red-600"
                    aria-label={`Remove ${person.label}`}
                  >
                    ✕
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  {COSTING_LABELS.map((c) => (
                    <button
                      key={c.value}
                      onClick={() => updatePerson(person.id, { costing: c.value })}
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        person.costing === c.value
                          ? "bg-neutral-900 text-white"
                          : "bg-neutral-100 text-neutral-600"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                  <label className="ml-auto flex items-center gap-1 text-xs text-neutral-600">
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={person.timeMinutes}
                      onChange={(e) => updatePerson(person.id, { timeMinutes: Number(e.target.value) })}
                      className="w-14 rounded border border-neutral-300 px-1 py-0.5 text-right"
                      aria-label={`${person.label} minutes`}
                    />
                    min
                  </label>
                </div>
              </div>
            ))}
          </section>

          <button
            onClick={() => void runReachability(people)}
            disabled={loading || people.length === 0}
            className="rounded-full bg-orange-600 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-500 disabled:opacity-50"
          >
            {loading ? "Computing…" : result ? "Recompute" : "Find our spot"}
          </button>

          {error && <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}

          {result && (
            <section className="rounded-lg border border-neutral-200 p-3">
              {result.intersection ? (
                <div>
                  <p className="text-sm font-semibold">Common ground found</p>
                  <p className="mt-1 text-xs text-neutral-600">
                    Everyone can reach <strong>{result.intersectionAreaKm2?.toFixed(2)} km²</strong> within
                    their time budgets.
                  </p>
                </div>
              ) : result.partial ? (
                <div>
                  <p className="text-sm font-semibold">No single spot for everyone</p>
                  <p className="mt-1 text-xs text-neutral-600">
                    Largest overlapping group: {result.partial.includedIds.length} of {people.length} people (
                    {result.partial.includedIds.map(labelOf).join(", ")}), covering{" "}
                    {result.partial.areaKm2.toFixed(2)} km².
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">
                    Left out: {result.partial.excludedIds.map(labelOf).join(", ")}
                  </p>
                  <button
                    onClick={() => setShowPartial((v) => !v)}
                    className="mt-2 rounded-full bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    {showPartial ? "Hide partial overlap" : "Show partial overlap"}
                  </button>
                </div>
              ) : (
                <p className="text-sm text-neutral-600">
                  No overlap at all — try larger time budgets or closer locations.
                </p>
              )}
              <ul className="mt-2 space-y-0.5">
                {result.polygons.map((poly) => (
                  <li key={poly.id} className="text-[11px] text-neutral-500">
                    {labelOf(poly.id)}: {poly.areaKm2.toFixed(1)} km² reachable
                  </li>
                ))}
              </ul>
            </section>
          )}

          {activeGeometry && (
            <section className="rounded-lg border border-neutral-200 p-3">
              <h2 className="text-xs font-semibold tracking-wider text-neutral-500 uppercase">Places in reach</h2>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="restaurants cafes bars"
                className="mt-2 w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
              />
              <button
                onClick={() => void findPlaces()}
                disabled={venuesLoading}
                className="mt-2 w-full rounded-full bg-neutral-900 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {venuesLoading ? "Searching…" : "Find places everyone can reach"}
              </button>
              {venues && (
                <>
                  <ul className="mt-3 space-y-2">
                    {venues.map((v) => (
                      <li key={v.placeId} className="flex gap-2 rounded-lg border border-neutral-100 p-2">
                        {v.photoName && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`/api/place-photo?name=${encodeURIComponent(v.photoName)}&w=512`}
                            alt=""
                            className="h-14 w-14 shrink-0 rounded object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{v.name}</p>
                          <p className="text-[11px] text-neutral-500">
                            {v.rating ? `${v.rating}★ (${v.userRatingCount ?? 0})` : "No rating"}
                          </p>
                          <p className="mt-0.5 flex flex-wrap gap-1">
                            {v.travelMinutes.map((t) => {
                              const limit = people.find((p) => p.id === t.personId)?.timeMinutes;
                              const over = t.minutes != null && limit != null && t.minutes > limit;
                              return (
                                <span
                                  key={t.personId}
                                  className={`rounded-full px-1.5 py-px text-[10px] ${over ? "bg-red-100 text-red-700" : "bg-green-100 text-green-800"}`}
                                >
                                  {t.label}: {t.minutes != null ? `${Math.round(t.minutes)}m` : "—"}
                                </span>
                              );
                            })}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {venues.length > 0 && (
                    <button
                      onClick={() => void analyze()}
                      disabled={analyzeLoading}
                      className="mt-3 w-full rounded-full bg-orange-600 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      {analyzeLoading ? "AI ranking…" : "AI-rank these spots"}
                    </button>
                  )}
                </>
              )}
            </section>
          )}

          {analyzeResult && (
            <section className="rounded-lg border border-orange-200 bg-orange-50 p-3">
              <p className="text-xs font-semibold tracking-wider text-orange-800 uppercase">AI verdict</p>
              <p className="mt-1 text-sm font-semibold">{analyzeResult.winner.name} ({analyzeResult.winner.score.toFixed(1)})</p>
              <p className="mt-0.5 text-xs text-neutral-700">{analyzeResult.winner.why}</p>
              <p className="mt-2 text-xs text-neutral-700">{analyzeResult.summary}</p>
              <ul className="mt-2 space-y-1">
                {analyzeResult.backups.map((b) => (
                  <li key={b.name} className="text-xs text-neutral-600">
                    <strong>{b.name}</strong> ({b.score.toFixed(1)}) — {b.why}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[10px] text-neutral-400">Ranking cost: ${analyzeResult.costUsd.toFixed(4)}</p>
            </section>
          )}
        </aside>

        <main className="relative min-w-0 flex-1">
          {/* z-0 + isolate keeps Google Maps canvas markers below UI popovers */}
          <div className="relative z-0 isolate h-full w-full overflow-hidden bg-neutral-200">
            <EmberMap
              people={people}
              polygons={result?.polygons ?? []}
              intersection={result?.intersection ?? null}
              intersectionAreaKm2={result?.intersectionAreaKm2 ?? null}
              partial={partialShown}
              mode={mode}
            />
            {!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY && (
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="max-w-sm rounded-lg bg-white p-4 text-center text-sm text-neutral-600 shadow">
                  Set <code className="rounded bg-neutral-100 px-1">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> in
                  .env.local to load the map.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
