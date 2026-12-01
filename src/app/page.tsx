"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EmberMap, PERSON_COLORS, type MapMode } from "@/components/EmberMap";
import { PersonAutocomplete } from "@/components/PersonAutocomplete";
import { DetailSheet } from "@/components/DetailSheet";
import { SafePhoto } from "@/components/SafePhoto";
import { ReceiptPill } from "@/components/Receipt";
import { PRESETS, presetToPeople, personId } from "@/lib/presets";
import type { Costing, IsochroneResponse, Person } from "@/lib/types";
import type { VenueResult } from "@/app/api/places/route";
import type { PlanChange, PlanPerson, PlanResult } from "@/app/api/plan/route";

const COSTING_LABELS: { value: Costing; label: string }[] = [
  { value: "auto", label: "Drive" },
  { value: "bicycle", label: "Bike" },
  { value: "pedestrian", label: "Walk" },
];

interface SavedPreset {
  id: string;
  name: string;
  people: { label: string; name?: string; lat: number; lng: number; costing: Costing; timeMinutes: number }[];
  vibe: string;
  mustHaves: string;
}

type Stage = "idle" | "reach" | "places" | "analyze" | "done";

function priceSymbol(level: string): string {
  const normalized = level.replace("PRICE_LEVEL_", "");
  const count = { FREE: 0, CHEAP: 1, MODERATE: 2, EXPENSIVE: 3, VERY_EXPENSIVE: 4 }[normalized] ?? 0;
  return count === 0 ? "Free" : "$".repeat(count);
}

const STAGE_LABEL: Record<Stage, string> = {
  idle: "",
  reach: "Finding common ground…",
  places: "Searching places everyone can reach…",
  analyze: "Muse Ember is ranking…",
  done: "",
};

type PlaceFilter = "all" | "top" | "fair" | "saved";

function loadSavedPlaceIds(): Set<string> {
  try {
    const raw = localStorage.getItem("embermeet.saved.v1");
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem("ember-presets");
    const parsed = raw ? (JSON.parse(raw) as SavedPreset[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function Page() {
  const [people, setPeople] = useState<Person[]>(() => presetToPeople(PRESETS[0]));
  const [activePreset, setActivePreset] = useState<string>(PRESETS[0].id);
  const [theme, setTheme] = useState<MapMode>("light");
  const [result, setResult] = useState<IsochroneResponse | null>(null);
  const [showPartial, setShowPartial] = useState(false);
  const [fitKey, setFitKey] = useState(0);
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [vibe, setVibe] = useState("");
  const [mustHaves, setMustHaves] = useState("");
  const [venues, setVenues] = useState<VenueResult[] | null>(null);
  const [analyze, setAnalyze] = useState<{
    winner: { placeId: string; name: string; score: number; why: string };
    backups: { placeId: string; name: string; score: number; why: string }[];
    summary: string;
    stage1Scores: { placeId: string; score: number; oneLine: string }[];
  } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [planInput, setPlanInput] = useState("");
  const [planMessage, setPlanMessage] = useState<string | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [undoStack, setUndoStack] = useState<{ people: Person[]; vibe: string; label: string }[]>([]);
  const [editOpen, setEditOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>([]);
  const [savedPlaces, setSavedPlaces] = useState<Set<string>>(() => loadSavedPlaceIds());
  const [filter, setFilter] = useState<PlaceFilter>("all");
  const [newPresetOpen, setNewPresetOpen] = useState(false);
  const [newPresetName, setNewPresetName] = useState("");
  const [planBusy, setPlanBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const startedRef = useRef(false);

  const running = stage === "reach" || stage === "places" || stage === "analyze";
  const activeGeometry = result?.intersection ?? (showPartial && result?.partial ? result.partial.geometry : null);

  useEffect(() => {
    setSavedPresets(loadSavedPresets());
    // Read persisted theme after mount (avoids SSR hydration mismatch).
    const saved = localStorage.getItem("ember-theme");
    if (saved === "light" || saved === "dark" || saved === "satellite") setTheme(saved);
  }, []);

  useEffect(() => {
    localStorage.setItem("ember-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!newPresetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNewPresetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newPresetOpen]);

  const runFlow = useCallback(async (current: Person[], vibeStr: string, mustHavesStr: string) => {
    abortRef.current?.abort();
    const ctl = new AbortController();
    abortRef.current = ctl;
    const signal = ctl.signal;
    setError(null);
    setSelectedId(null);
    setHoveredId(null);
    setVenues(null);
    setAnalyze(null);
    setStage("reach");
    setProgress(8);
    try {
      const isoRes = await fetch("/api/isochrone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origins: current }),
        signal,
      });
      const iso = (await isoRes.json()) as IsochroneResponse & { error?: string };
      if (!isoRes.ok) throw new Error(iso.error ?? `Reachability failed (${isoRes.status})`);
      setResult(iso);
      setFitKey((k) => k + 1);
      setShowPartial(false);
      setProgress(35);

      const geometry = iso.intersection ?? iso.partial?.geometry ?? null;
      if (!geometry) {
        setStage("done");
        setProgress(100);
        return;
      }

      setStage("places");
      // On a partial overlap, only the included group's travel
      // minutes are meaningful.
      const specificQuery = [vibeStr, mustHavesStr].filter(Boolean).join(" ").trim();
      const query = specificQuery || "restaurants cafes bars";
      const reachable = iso.intersection
        ? current
        : current.filter((p) => iso.partial?.includedIds.includes(p.id));
      const placesRes = await fetch("/api/places", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ geometry, people: reachable, query }),
        signal,
      });
      const placesData = (await placesRes.json()) as { venues?: VenueResult[]; error?: string };
      if (!placesRes.ok) throw new Error(placesData.error ?? `Places search failed (${placesRes.status})`);
      let found = placesData.venues ?? [];
      if (specificQuery && found.length === 0) {
        const retryRes = await fetch("/api/places", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ geometry, people: reachable, query: "restaurants cafes bars" }),
          signal,
        });
        const retryData = (await retryRes.json()) as { venues?: VenueResult[]; error?: string };
        if (retryRes.ok && retryData.venues) found = retryData.venues;
      }
      setVenues(found);
      setProgress(65);
      if (found.length === 0) {
        setStage("done");
        setProgress(100);
        return;
      }

      setStage("analyze");
      const analyzeRes = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ venues: found, vibe: vibeStr || undefined }),
        signal,
      });
      const analyzeData = (await analyzeRes.json()) as typeof analyze & { error?: string };
      if (!analyzeRes.ok) throw new Error(analyzeData.error ?? `AI ranking failed (${analyzeRes.status})`);
      setAnalyze(analyzeData as NonNullable<typeof analyze>);
      setProgress(100);
      setStage("done");
    } catch (err) {
      if (signal.aborted) return;
      setError(err instanceof Error ? err.message : "Something went wrong");
      setVenues(null);
      setAnalyze(null);
      setStage("done");
    }
  }, []);

  // Single-flow auto-run on first load.
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void runFlow(people, "", "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updatePerson = (id: string, patch: Partial<Person>) => {
    setPeople((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    setActivePreset("");
  };

  const removePerson = (id: string) => {
    if (people.length <= 2) return;
    setPeople((ps) => ps.filter((p) => p.id !== id));
  };

  const addPerson = () => {
    if (people.length >= 12) return;
    setPeople((ps) => [
      ...ps,
      { id: personId(ps.length), label: "", name: "", lat: 25.82, lng: -80.19, costing: "auto" as Costing, timeMinutes: 20 },
    ]);
  };

  const applyPreset = (presetId: string) => {
    const builtIn = PRESETS.find((p) => p.id === presetId);
    if (builtIn) {
      const next = presetToPeople(builtIn);
      setPeople(next);
      setActivePreset(presetId);
      setVibe("");
      setMustHaves("");
      void runFlow(next, "", "");
      return;
    }
    const saved = savedPresets.find((p) => p.id === presetId);
    if (saved) {
      const next = saved.people.map((p, i) => ({ ...p, id: personId(i) }));
      setPeople(next);
      setVibe(saved.vibe);
      setMustHaves(saved.mustHaves);
      setActivePreset(presetId);
      void runFlow(next, saved.vibe, saved.mustHaves);
    }
  };

  const saveCurrentPreset = () => {
    const name = newPresetName.trim() || `Setup ${savedPresets.length + 1}`;
    const preset: SavedPreset = {
      id: `saved-${Date.now().toString(36)}`,
      name,
      people: people.map((p) => ({ label: p.label, name: p.name, lat: p.lat, lng: p.lng, costing: p.costing, timeMinutes: p.timeMinutes })),
      vibe,
      mustHaves,
    };
    const next = [...savedPresets, preset];
    setSavedPresets(next);
    localStorage.setItem("ember-presets", JSON.stringify(next));
    setActivePreset(preset.id);
    setNewPresetOpen(false);
    setNewPresetName("");
  };

  const deletePreset = (presetId: string) => {
    setSavedPresets((prev) => {
      const next = prev.filter((p) => p.id !== presetId);
      localStorage.setItem("ember-presets", JSON.stringify(next));
      return next;
    });
    if (activePreset === presetId) {
      const fallback = PRESETS[0];
      setActivePreset(fallback.id);
      const next = presetToPeople(fallback);
      setPeople(next);
      setVibe("");
      setMustHaves("");
      void runFlow(next, "", "");
    }
  };

  const aiNewPreset = async () => {
    setPlanBusy(true);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message:
            "Invent a complete new EmberMeet preset: a fun South Florida group of 2-5 people, sensing varied neighborhoods, mixed walk/bike/drive modes, varied 10-40 minute budgets. Return action replace with the full people list and a vibe.",
          people: [],
        }),
      });
      const data = (await res.json()) as PlanResult & { error?: string; people?: PlanPerson[] | null };
      if (!res.ok) throw new Error(data.error ?? "AI preset failed");
      const value = data as PlanResult & { people?: PlanPerson[] | null };
      if (value.action === "replace" && Array.isArray(value.people)) {
        const next: Person[] = value.people.map((p, i) => ({
          id: personId(i),
          label: p.label,
          name: p.name,
          lat: p.lat,
          lng: p.lng,
          costing: p.costing as Costing,
          timeMinutes: p.timeMinutes,
        }));
        setUndoStack((stack) => [...stack, { people, vibe, label: "AI preset" }]);
        setPeople(next);
        if (data.vibe) setVibe(data.vibe);
        const name = newPresetName.trim() || "AI preset";
        const preset: SavedPreset = {
          id: `ai-${Date.now().toString(36)}`,
          name,
          people: next.map((p) => ({ label: p.label, name: p.name, lat: p.lat, lng: p.lng, costing: p.costing, timeMinutes: p.timeMinutes })),
          vibe: data.vibe ?? "",
          mustHaves,
        };
        setSavedPresets((prev) => {
          const merged = [...prev, preset];
          localStorage.setItem("ember-presets", JSON.stringify(merged));
          return merged;
        });
        setActivePreset(preset.id);
        void runFlow(next, data.vibe ?? vibe, mustHaves);
      }
      setNewPresetOpen(false);
      setNewPresetName("");
    } catch {
      setError("AI preset generation failed");
    } finally {
      setPlanBusy(false);
    }
  };

  const applyPlan = (plan: PlanResult, label: string): Person[] => {
    setUndoStack((stack) => [...stack, { people, vibe, label }]);
    const value = plan as PlanResult & { people?: PlanPerson[] | null; changes?: PlanChange[] | null };
    let next = people;
    if (plan.action === "replace" && Array.isArray(value.people)) {
      next = value.people.map((p, i) => ({
        id: personId(i),
        label: p.label,
        name: p.name,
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
            name: change.person.name,
            lat: change.person.lat,
            lng: change.person.lng,
            costing: change.person.costing as Costing,
            timeMinutes: change.person.timeMinutes,
          }];
        } else if (change.op === "update") {
          next = next.map((p) =>
            p.id === change.id ? { ...p, ...change.fields, costing: (change.fields.costing as Costing) ?? p.costing } : p,
          );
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
        void runFlow(next, data.vibe ?? vibe, mustHaves);
      } else if (data.vibe) {
        // "make it quiet patio" — a vibe-only edit still re-ranks.
        setVibe(data.vibe);
        void runFlow(people, data.vibe, mustHaves);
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
    void runFlow(last.people, last.vibe, mustHaves);
    setPlanMessage(`Undone: ${last.label}`);
  };

  const pins = useMemo(() => {
    if (!venues) return [];
    const order = analyze?.stage1Scores?.map((s) => s.placeId) ?? venues.map((v) => v.placeId);
    const winnerId = analyze?.winner.placeId;
    return order
      .slice(0, 12)
      .map((placeId, i) => {
        const v = venues.find((x) => x.placeId === placeId);
        if (!v) return null;
        const isWinner = placeId === winnerId;
        const score = isWinner && analyze?.winner.score != null
          ? analyze.winner.score
          : analyze?.stage1Scores.find((s) => s.placeId === placeId)?.score ?? 0;
        return { placeId, lat: v.lat, lng: v.lng, rank: i + 1, name: v.name, score, isWinner };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);
  }, [venues, analyze]);

  const selectedVenue = venues?.find((v) => v.placeId === selectedId) ?? null;
  const scoreOf = (placeId: string) => {
    if (analyze?.winner.placeId === placeId) {
      const stage1 = analyze?.stage1Scores?.find((s) => s.placeId === placeId);
      if (stage1) return { ...stage1, score: analyze.winner.score };
      return { score: analyze.winner.score, oneLine: analyze.winner.why };
    }
    return analyze?.stage1Scores.find((s) => s.placeId === placeId) ?? null;
  };
  const whyOf = (placeId: string) =>
    placeId === analyze?.winner.placeId ? analyze.winner.why : analyze?.backups.find((b) => b.placeId === placeId)?.why ?? null;
  const toggleSaved = (placeId: string) => {
    setSavedPlaces((prev) => {
      const next = new Set(prev);
      if (next.has(placeId)) next.delete(placeId);
      else next.add(placeId);
      localStorage.setItem("embermeet.saved.v1", JSON.stringify([...next]));
      return next;
    });
  };

  const labelOf = (id: string) => people.find((p) => p.id === id)?.name || people.find((p) => p.id === id)?.label || id;
  const dark = theme === "dark";
  const partialShown = showPartial && result?.partial ? result.partial.geometry : null;

  const rankedCards = useMemo(() => {
    if (!venues) return [];
    const order = analyze?.stage1Scores?.map((s) => s.placeId) ?? venues.map((v) => v.placeId);
    const candidates = order
      .map((placeId) => venues.find((v) => v.placeId === placeId))
      .filter((v): v is VenueResult => Boolean(v));
    const winnerId = analyze?.winner.placeId;
    const scoreFor = (v: VenueResult) => {
      if (v.placeId === winnerId) return analyze!.winner.score;
      return analyze?.stage1Scores.find((s) => s.placeId === v.placeId)?.score ?? 0;
    };
    return [...candidates].sort((a, b) => {
      const aIsWinner = a.placeId === winnerId;
      const bIsWinner = b.placeId === winnerId;
      if (aIsWinner && !bIsWinner) return -1;
      if (!aIsWinner && bIsWinner) return 1;
      return scoreFor(b) - scoreFor(a);
    });
  }, [venues, analyze]);

  const filteredCards = useMemo(() => {
    switch (filter) {
      case "top":
        return rankedCards.filter((v) => (v.rating ?? 0) >= 4.5);
      case "fair":
        return rankedCards.filter((v) => v.withinAllLimits);
      case "saved":
        return rankedCards.filter((v) => savedPlaces.has(v.placeId));
      default:
        return rankedCards;
    }
  }, [rankedCards, filter, savedPlaces]);

  return (
    <div className={`${dark ? "dark" : ""} flex h-dvh w-full overflow-hidden bg-stone-100 text-neutral-900 dark:bg-[#17181a] dark:text-neutral-100`}>
      <aside
        className={`${sidebarOpen ? "flex" : "hidden"} fixed inset-0 z-50 w-full flex-col overflow-visible border-r border-neutral-200 bg-white md:relative md:inset-auto md:z-20 md:w-[408px] md:shrink-0 dark:border-white/10 dark:bg-[#202124]`}
      >
        <button
          onClick={() => setSidebarOpen(false)}
          aria-label="Collapse sidebar"
          className="md:flex hidden absolute top-1/2 -right-5 -translate-y-1/2 h-12 w-5 items-center justify-center rounded-r-lg border border-l-0 border-neutral-200 bg-white shadow dark:border-white/10 dark:bg-[#202124]"
        >
          {"\u2039"}
        </button>
        <button
          onClick={() => setSidebarOpen(false)}
          className="absolute bottom-4 left-4 z-40 rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white shadow-lg md:hidden dark:bg-white dark:text-neutral-900"
        >
          Show map
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
          {selectedVenue ? (
            <DetailSheet
              venue={selectedVenue}
              score={scoreOf(selectedVenue.placeId)}
              why={whyOf(selectedVenue.placeId)}
              isWinner={selectedVenue.placeId === analyze?.winner.placeId}
              people={people}
              onClose={() => setSelectedId(null)}
              saved={savedPlaces.has(selectedVenue.placeId)}
              onToggleSaved={toggleSaved}
            />
          ) : (
            <>
              <section>
                <div className="flex items-center gap-2 rounded-full border border-neutral-200 bg-white pr-1.5 pl-3 shadow-sm dark:border-white/15 dark:bg-[#292a2d]">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-amber-500" width="20" height="20"><path d="M12 2.5c.8 3-1.2 4.6-2.4 6.2C8.3 10.4 7 11.8 7 14a5 5 0 0 0 10 0c0-1.2-.4-2.3-1-3.2-.3 1-.9 1.7-1.7 2.1.3-3.4-.6-7.4-2.3-10.4z"/></svg>
                  <input
                    value={planInput}
                    onChange={(e) => setPlanInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && void submitPlan()}
                    placeholder="Who's meeting, where, and the vibe…"
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                  />
                  <button
                    onClick={() => void submitPlan()}
                    disabled={planLoading || !planInput.trim()}
                    aria-label="Send"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-sm text-white disabled:opacity-40 dark:bg-white dark:text-neutral-900"
                  >
                    {planLoading ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : "→"}
                  </button>
                </div>
                {planMessage && <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-300">{planMessage}</p>}
                {undoStack.length > 0 && (
                  <button onClick={undoPlan} className="mt-1 text-xs font-medium text-orange-700 underline dark:text-orange-400">
                    Undo ({undoStack[undoStack.length - 1].label})
                  </button>
                )}
              </section>

              <section className="flex flex-wrap gap-1.5" aria-label="People">
                {people.map((person, i) => (
                  <button
                    key={person.id}
                    onClick={() => setEditOpen(true)}
                    className="flex items-center gap-1.5 rounded-full border border-neutral-200 py-1 pr-2.5 pl-1 text-xs dark:border-neutral-700"
                    title={`${person.label} — ${person.costing}, ${person.timeMinutes} min`}
                  >
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold whitespace-nowrap text-white"
                      style={{ backgroundColor: PERSON_COLORS[i % PERSON_COLORS.length] }}
                    >
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="font-medium whitespace-nowrap">{person.name || person.label}</span>
                    <span className="text-neutral-500 dark:text-neutral-400">{person.timeMinutes}m</span>
                  </button>
                ))}
                <button
                  onClick={() => setEditOpen((v) => !v)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    editOpen
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900"
                      : "border-neutral-300 text-neutral-700 hover:border-neutral-500 dark:border-neutral-700 dark:text-neutral-300"
                  }`}
                >
                  {editOpen ? "▾ Vibe & people" : "▸ Vibe & people"}
                </button>
              </section>

              {editOpen && (
                <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
                  <label className="block text-xs font-medium">
                    Vibe
                    <input
                      value={vibe}
                      onChange={(e) => setVibe(e.target.value)}
                      placeholder="date night, casual, loud…"
                      className="mt-1 w-full rounded border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-800"
                    />
                  </label>
                  <label className="block text-xs font-medium">
                    Must-haves
                    <input
                      value={mustHaves}
                      onChange={(e) => setMustHaves(e.target.value)}
                      placeholder="e.g. outdoor seating, salsa dancing"
                      className="mt-1 w-full rounded border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-800"
                    />
                  </label>
                  {people.map((person, i) => (
                    <div key={person.id} className="rounded-lg border border-neutral-200 p-2.5 dark:border-neutral-700">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: PERSON_COLORS[i % PERSON_COLORS.length] }}
                        >
                          {String.fromCharCode(65 + i)}
                        </span>
                        <input
                          value={person.name ?? ""}
                          onChange={(e) => updatePerson(person.id, { name: e.target.value })}
                          placeholder="Name"
                          aria-label="Person name"
                          className="w-24 shrink-0 rounded border border-neutral-300 bg-white px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-800"
                        />
                        <PersonAutocomplete
                          label={person.label}
                          onSelect={(details) => updatePerson(person.id, details)}
                        />
                        <button
                          onClick={() => removePerson(person.id)}
                          disabled={people.length <= 2}
                          className="shrink-0 text-xs text-neutral-400 hover:text-red-600 disabled:opacity-30 disabled:hover:text-neutral-400"
                          aria-label={`Remove ${person.label || "person"}`}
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
                                ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                                : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
                            }`}
                          >
                            {c.label}
                          </button>
                        ))}
                        <span className="ml-auto text-xs font-medium">{person.timeMinutes}m</span>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={45}
                        value={person.timeMinutes}
                        onChange={(e) => updatePerson(person.id, { timeMinutes: Number(e.target.value) })}
                        className="mt-1 w-full accent-orange-600"
                        aria-label={`${person.label} travel time 5 to 45 minutes`}
                      />
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <button
                      onClick={addPerson}
                      disabled={people.length >= 12}
                      className="flex-1 rounded-full border border-neutral-300 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-neutral-700"
                    >
                      + Add person
                    </button>
                    <button
                      onClick={() => { setEditOpen(false); void runFlow(people, vibe, mustHaves); }}
                      disabled={running}
                      className="flex-1 rounded-full bg-orange-600 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {running ? STAGE_LABEL[stage] : "Recompute"}
                    </button>
                  </div>
                </section>
              )}

              {error && <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}

              {stage === "analyze" && venues && venues.length > 0 && (
                <p className="inline-flex items-center gap-1.5 self-start rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-800 dark:bg-orange-900 dark:text-orange-200">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-orange-500" />
                  Muse Ember is scoring…
                </p>
              )}

              {running && (!venues || venues.length === 0) && (
                <>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">{STAGE_LABEL[stage]}</p>
                  <ul className="flex flex-col gap-2" aria-label="Loading">
                    {[0, 1, 2].map((n) => (
                      <li key={n} className="flex animate-pulse gap-2 rounded-xl border border-neutral-200 p-2 dark:border-neutral-700">
                        <span className="min-w-0 flex-1 space-y-2">
                          <span className="block h-4 w-2/3 rounded bg-neutral-200 dark:bg-neutral-700" />
                          <span className="block h-3 w-1/2 rounded bg-neutral-200 dark:bg-neutral-700" />
                          <span className="block h-3 w-1/3 rounded bg-neutral-200 dark:bg-neutral-700" />
                        </span>
                        <span className="h-14 w-14 shrink-0 rounded bg-neutral-200 dark:bg-neutral-700" />
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {result && !result.intersection && result.partial ? (
                <section className="rounded-lg border border-neutral-200 p-3 text-sm dark:border-white/10">
                  <p>No single spot for everyone ({result.partial.includedIds.length} of {people.length}).</p>
                  <button
                    onClick={() => setShowPartial((v) => !v)}
                    className="mt-1.5 rounded-full bg-neutral-900 px-3 py-1 text-xs font-medium text-white dark:bg-white dark:text-neutral-900"
                  >
                    {showPartial ? "Hide partial overlap" : "Show partial overlap"}
                  </button>
                </section>
              ) : result && !result.intersection && !result.partial ? (
                <p className="text-sm text-neutral-600 dark:text-neutral-300">No overlap at all — widen budgets.</p>
              ) : null}

              {venues && venues.length > 0 && (
                <>
                  {analyze && (
                    <section className="rounded-2xl border border-neutral-200/80 bg-neutral-50 p-4 dark:border-white/10 dark:bg-[#292a2d]">
                      <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                        ✦ Muse Ember
                      </p>
                      <p className="mt-1 text-[15px] font-semibold leading-snug">
                        {analyze.winner.name} ({analyze.winner.score.toFixed(1)})
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">{analyze.winner.why}</p>
                      <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                        <span aria-hidden className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                        {analyze.summary}
                      </p>
                      <button
                        onClick={() => setSelectedId(analyze.winner.placeId)}
                        className="mt-2 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        See top pick →
                      </button>
                    </section>
                  )}
                  {result?.intersection && (
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{filteredCards.length} places · {result.intersectionAreaKm2?.toFixed(1)} km² fair zone</p>
                  )}
                  <div className="flex flex-wrap gap-1.5" aria-label="Filter places">
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "top", label: "Top rated" },
                        { id: "fair", label: "Fair travel" },
                        { id: "saved", label: savedPlaces.size > 0 ? `Saved (${savedPlaces.size})` : "Saved" },
                      ] as { id: PlaceFilter; label: string }[]
                    ).map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setFilter(f.id)}
                        aria-pressed={filter === f.id}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition ${
                          filter === f.id
                            ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900"
                            : "border-neutral-300 text-neutral-700 hover:border-neutral-500 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-neutral-500"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <ul className="divide-y divide-neutral-200 dark:divide-white/10">
                    {filteredCards.length === 0 && (
                      <li className="py-3 text-xs text-neutral-500 dark:text-neutral-400">
                        Nothing matches this filter yet.
                      </li>
                    )}
                    {filteredCards.map((v) => {
                      const isWinner = v.placeId === analyze?.winner.placeId;
                      const score = scoreOf(v.placeId);
                      const starCount = v.rating ? Math.round(v.rating) : 0;
                      return (
                        <li key={v.placeId}>
                          <div
                            role="button"
                            tabIndex={0}
                            onMouseEnter={() => setHoveredId(v.placeId)}
                            onMouseLeave={() => setHoveredId(null)}
                            onClick={() => setSelectedId(v.placeId)}
                            onKeyDown={(e) => { if (e.key === "Enter") setSelectedId(v.placeId); }}
                            className="flex cursor-pointer gap-3 py-3 text-left"
                          >
                            <div className="min-w-0 flex-1">
                              {isWinner && (
                                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">✦ Ember top pick</p>
                              )}
                              <div className="flex items-center gap-1.5">
                                <h3 className="truncate text-sm font-medium">{v.name}</h3>
                                <button
                                  onClick={(e) => { e.stopPropagation(); toggleSaved(v.placeId); }}
                                  aria-label={savedPlaces.has(v.placeId) ? "Unsave this place" : "Save this place"}
                                  aria-pressed={savedPlaces.has(v.placeId)}
                                  className={`shrink-0 text-sm leading-none ${savedPlaces.has(v.placeId) ? "text-red-500" : "text-neutral-400 hover:text-red-400 dark:text-neutral-500"}`}
                                >
                                  {savedPlaces.has(v.placeId) ? "♥" : "♡"}
                                </button>
                              </div>
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400">
                                {v.rating ? (
                                  <>
                                    <span className="font-medium text-neutral-700 dark:text-neutral-200">{v.rating.toFixed(1)}</span>
                                    <span aria-hidden>
                                      {[0, 1, 2, 3, 4].map((s) => (
                                        <span key={s} style={s < starCount ? { color: "#fbbc04" } : undefined} className={s < starCount ? "" : "text-neutral-300 dark:text-neutral-600"}>★</span>
                                      ))}
                                    </span>
                                    <span>({v.userRatingCount?.toLocaleString() ?? 0})</span>
                                    {v.priceLevel && <span>· {priceSymbol(v.priceLevel)}</span>}
                                  </>
                                ) : (
                                  <span>No rating</span>
                                )}
                              </p>
                              <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs">
                                {v.travelMinutes.map((t, ti) => {
                                  const limit = people.find((p) => p.id === t.personId)?.timeMinutes;
                                  const over = t.minutes != null && limit != null && Math.round(t.minutes) > limit;
                                  return (
                                    <span key={t.personId} className="inline-flex items-center gap-1">
                                      <span aria-hidden style={{ color: PERSON_COLORS[ti % PERSON_COLORS.length] }}>●</span>
                                      <span className={over ? "font-medium text-red-600 dark:text-red-400" : ""}>{t.label} {t.minutes != null ? `${Math.round(t.minutes)}m` : "—"}</span>
                                    </span>
                                  );
                                })}
                              </p>
                              <p className="mt-1 line-clamp-2 text-xs text-neutral-600 dark:text-neutral-300">
                                {whyOf(v.placeId) ?? score?.oneLine ?? ""}
                              </p>
                              {score && (
                                <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">{Math.round(score.score)}% match</p>
                              )}
                            </div>
                            {v.photoName && (
                              <SafePhoto
                                photoName={v.photoName}
                                name={v.name}
                                width={512}
                                className="h-20 w-20 shrink-0 self-start rounded-xl object-cover"
                                tileClassName="h-20 w-20 rounded-xl"
                              />
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}

              {!running && venues && venues.length === 0 && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">No places matched — try a broader vibe or larger travel budget.</p>
              )}
              {!running && !analyze && venues && venues.length > 0 && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Places found — AI ranking…</p>
              )}
            </>
          )}
        </div>
      </aside>

        <main className="relative min-w-0 flex-1 overflow-hidden">
          {running && (
            <div className="absolute top-0 right-0 left-0 z-40 h-0.5" aria-hidden>
              <div className="h-full bg-orange-500 transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          )}
          <div className="absolute top-3 left-3 z-40 flex max-w-[min(100%-220px,820px)] items-center gap-1.5 overflow-x-auto rounded-full bg-white/90 p-1.5 shadow-lg backdrop-blur dark:bg-neutral-900/90">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset.id)}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition ${
                  activePreset === preset.id
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900"
                    : "border-neutral-300 text-neutral-700 hover:border-neutral-500 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-neutral-500"
                }`}
              >
                {preset.name} · {preset.people.length}
              </button>
            ))}
            {savedPresets.map((preset) => (
              <span
                key={preset.id}
                className={`flex shrink-0 items-center rounded-full border transition ${
                  activePreset === preset.id
                    ? "border-orange-600 bg-orange-600 text-white"
                    : "border-orange-300 text-orange-700 dark:border-orange-700 dark:text-orange-300"
                }`}
              >
                <button
                  onClick={() => applyPreset(preset.id)}
                  className="rounded-full py-1 pr-1 pl-2.5 text-xs font-medium whitespace-nowrap"
                >
                  {preset.name} · {preset.people.length}
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); deletePreset(preset.id); }}
                  aria-label={`Delete preset ${preset.name}`}
                  className="pr-2 pl-1 leading-none"
                >
                  ×
                </button>
              </span>
            ))}
            <button
              onClick={() => setNewPresetOpen((v) => !v)}
              aria-label="New preset"
              className="shrink-0 rounded-full border border-dashed border-neutral-400 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-neutral-600 hover:border-neutral-900 dark:border-neutral-600 dark:text-neutral-300 dark:hover:border-white"
            >
              + New
            </button>
          </div>
          {newPresetOpen && (
            <>
              <button aria-label="Close" className="fixed inset-0 z-40 cursor-default" onClick={() => setNewPresetOpen(false)} />
              <div className="absolute top-16 left-3 z-50 w-64 rounded-xl border border-neutral-200 bg-white p-3 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
                <input
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  placeholder="Preset name"
                  className="w-full rounded border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-800"
                />
                <button
                  onClick={saveCurrentPreset}
                  className="mt-2 w-full rounded-full bg-neutral-900 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-neutral-900"
                >
                  Save current setup
                </button>
                <button
                  onClick={() => void aiNewPreset()}
                  disabled={planBusy}
                  className="mt-1.5 w-full rounded-full bg-orange-600 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {planBusy ? "Inventing…" : "AI: invent a preset"}
                </button>
              </div>
            </>
          )}
          <div className="absolute top-3 right-3 z-40 flex shrink-0 items-center gap-1 rounded-full bg-white/90 p-1 shadow-lg backdrop-blur dark:bg-neutral-900/90" role="tablist" aria-label="Map layer">
            {(["light", "dark", "satellite"] as MapMode[]).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={theme === m}
                onClick={() => setTheme(m)}
                className={`rounded-full px-2 py-1 text-xs font-medium capitalize transition sm:px-3 ${
                  theme === m ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          {!sidebarOpen && (
            <button
              onClick={() => setSidebarOpen(true)}
              className="absolute top-16 left-3 z-40 rounded-full bg-neutral-900 px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-white shadow-lg dark:bg-white dark:text-neutral-900"
            >
              {"\u2261"} EmberMeet
            </button>
          )}
          <div className="relative z-0 isolate h-full w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
            <EmberMap
              people={people}
              polygons={result?.polygons ?? []}
              intersection={result?.intersection ?? null}
              intersectionAreaKm2={result?.intersectionAreaKm2 ?? null}
              partial={partialShown}
              mode={theme}
              fitKey={fitKey}
              pins={pins}
              hoveredPinId={hoveredId}
              selectedPinId={selectedId}
              onPinClick={(id) => {
                setSelectedId(id);
                setSidebarOpen(true);
              }}
            />
            {!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY && (
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="max-w-sm rounded-lg bg-white p-4 text-center text-sm text-neutral-600 shadow dark:bg-neutral-900 dark:text-neutral-300">
                  Set <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-800">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> in
                  .env.local to load the map.
                </p>
              </div>
            )}
          </div>
          {/* Sibling of the z-0 isolated map container: always above every map pane/pin. */}
          <ReceiptPill />
          <div
            data-testid="map-legend"
            className="absolute bottom-4 left-4 z-30 hidden sm:flex items-center gap-3 rounded-full border border-neutral-200 bg-white/90 px-3 py-1.5 text-xs shadow-md backdrop-blur dark:border-white/10 dark:bg-[#202124]/90 dark:text-neutral-200"
          >
            {people.map((p, i) => (
              <span key={p.id} className="flex items-center gap-1.5 whitespace-nowrap">
                <span
                  aria-hidden
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: PERSON_COLORS[i % PERSON_COLORS.length] }}
                />
                <span>{`${p.name || p.label} ${p.timeMinutes}m`}</span>
              </span>
            ))}
            {(result?.intersection || result?.partial) && (
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-[3px] bg-emerald-600" />
                <span>Fair zone</span>
              </span>
            )}
          </div>
        </main>
    </div>
  );
}
