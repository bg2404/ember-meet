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

function ModeIcon({ costing }: { costing: Costing }) {
  const common = {
    width: 14,
    height: 14,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (costing === "pedestrian") {
    return (
      <svg {...common}>
        <circle cx="13" cy="4.5" r="1.8" fill="currentColor" stroke="none" />
        <path d="M12.5 8 10 13l2.5 2.5.8 4" />
        <path d="M10 13l-2.5 1.5L6 18" />
        <path d="M12.5 15.5 15 18l3.5.5" />
        <path d="M12.5 8l-2-1L8 5.5" />
        <path d="M12.5 8l2 2 2.2.5" />
      </svg>
    );
  }
  if (costing === "bicycle") {
    return (
      <svg {...common}>
        <circle cx="6" cy="17" r="3.2" />
        <circle cx="18" cy="17" r="3.2" />
        <path d="M6 17l3.5-7h5L18 17" />
        <path d="M9.5 10 8 5.5H5.5" />
        <path d="M13.5 5.5h-2l1.5 4.5" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M4 16v-2.2c0-.8.5-1.5 1.2-1.8L7.4 11 9.3 7.2c.3-.7 1-1.2 1.8-1.2h3.4c.7 0 1.3.4 1.7 1L19 11l2.2 1c.7.3 1.2 1 1.2 1.8V16" />
      <path d="M4 16h16" />
      <circle cx="7.5" cy="16.5" r="1.6" />
      <circle cx="16.5" cy="16.5" r="1.6" />
      <path d="M9.1 16.5h5.8" />
    </svg>
  );
}

function parseMustHaves(value: string | string[]): string[] {
  const raw = Array.isArray(value) ? value.join(",") : value;
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

interface SavedPreset {
  id: string;
  name: string;
  people: { label: string; name?: string; lat: number; lng: number; costing: Costing; timeMinutes: number }[];
  vibe: string;
  mustHaves: string;
}

type Stage = "idle" | "reach" | "places" | "analyze" | "done";

function priceSymbol(level: string): string {
  const map: Record<string, string> = {
    FREE: "Free",
    INEXPENSIVE: "$",
    CHEAP: "$",
    MODERATE: "$$",
    EXPENSIVE: "$$$",
    VERY_EXPENSIVE: "$$$$",
  };
  const normalized = level.replace("PRICE_LEVEL_", "").toUpperCase();
  return map[normalized] ?? level;
}

const STAGE_LABEL: Record<Stage, string> = {
  idle: "",
  reach: "Finding common ground…",
  places: "Searching places everyone can reach…",
  analyze: "Muse Ember is ranking…",
  done: "",
};

type PlaceFilter = string;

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
  const [baseTheme, setBaseTheme] = useState<"light" | "dark">("light");
  const [result, setResult] = useState<IsochroneResponse | null>(null);
  const [showPartial, setShowPartial] = useState(false);
  const [fitKey, setFitKey] = useState(0);
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [vibe, setVibe] = useState(() => PRESETS[0].vibe ?? "");
  const [mustHaves, setMustHaves] = useState(() => (PRESETS[0].mustHaves ?? []).join(", "));
  const [venues, setVenues] = useState<VenueResult[] | null>(null);
  const [analyze, setAnalyze] = useState<{
    winner: { placeId: string; name: string; score: number; why: string };
    backups: { placeId: string; name: string; score: number; why: string }[];
    summary: string;
    stage1Scores: { placeId: string; score: number; oneLine: string; matchedTags: string[] }[];
  } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [planInput, setPlanInput] = useState("");
  const [planMessage, setPlanMessage] = useState<string | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [undoStack, setUndoStack] = useState<{ people: Person[]; vibe: string; label: string }[]>([]);
  const [editOpen, setEditOpen] = useState(false);
  const [expandedPersonId, setExpandedPersonId] = useState<string | null>(null);
  const [mustHaveDraft, setMustHaveDraft] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>([]);
  const [savedPlaces, setSavedPlaces] = useState<Set<string>>(() => loadSavedPlaceIds());
  const [filter, setFilter] = useState<PlaceFilter>("all");
  const [newPresetOpen, setNewPresetOpen] = useState(false);
  const [newPresetName, setNewPresetName] = useState("");
  const [planBusy, setPlanBusy] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [placesSource, setPlacesSource] = useState<"live" | "showcase">("live");
  const [useVision, setUseVision] = useState(true);
  const [useCache, setUseCache] = useState(true);
  const [customMetaKey, setCustomMetaKey] = useState("");
  const [keyEditorOpen, setKeyEditorOpen] = useState(false);
  const [keyDraft, setKeyDraft] = useState("");
  const [serverConfig, setServerConfig] = useState<{
    hasMetaKey: boolean;
    hasPlacesKey: boolean;
    fallbackVenueCount: number;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const startedRef = useRef(false);
  const skipFirstSourceRef = useRef(true);

  const running = stage === "reach" || stage === "places" || stage === "analyze";
  const activeGeometry = result?.intersection ?? (showPartial && result?.partial ? result.partial.geometry : null);

  useEffect(() => {
    setSavedPresets(loadSavedPresets());
    // Read persisted theme after mount (avoids SSR hydration mismatch).
    const saved = localStorage.getItem("ember-theme");
    if (saved === "light" || saved === "dark" || saved === "satellite") {
      setTheme(saved);
      if (saved === "light" || saved === "dark") setBaseTheme(saved);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("ember-theme", theme);
    if (theme === "light" || theme === "dark") setBaseTheme(theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("ember-places-source", placesSource);
  }, [placesSource]);

  useEffect(() => {
    localStorage.setItem("ember-use-vision", useVision ? "1" : "0");
  }, [useVision]);

  useEffect(() => {
    localStorage.setItem("ember-use-cache", useCache ? "1" : "0");
  }, [useCache]);

  useEffect(() => {
    if (!newPresetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNewPresetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newPresetOpen]);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSettingsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settingsOpen]);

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
    setFilter("all");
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
        body: JSON.stringify({ geometry, people: reachable, query, source: placesSource }),
        signal,
      });
      const placesData = (await placesRes.json()) as { venues?: VenueResult[]; error?: string };
      if (!placesRes.ok) throw new Error(placesData.error ?? `Places search failed (${placesRes.status})`);
      let found = placesData.venues ?? [];
      if (specificQuery && found.length === 0) {
        const retryRes = await fetch("/api/places", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ geometry, people: reachable, query: "restaurants cafes bars", source: placesSource }),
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
        headers: {
          "Content-Type": "application/json",
          ...(customMetaKey.trim() ? { "x-meta-api-key": customMetaKey.trim() } : {}),
        },
        body: JSON.stringify({
          venues: found,
          vibe: vibeStr || undefined,
          mustHaves: parseMustHaves(mustHavesStr),
          useVision,
          useCache,
        }),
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
  }, [placesSource, useVision, useCache, customMetaKey]);

  // Fetch capability flags, restore session key + settings, then auto-run.
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    (async () => {
      // Custom Meta key lives in sessionStorage only — never localStorage.
      try {
        const savedKey = sessionStorage.getItem("ember-meta-key");
        if (savedKey) setCustomMetaKey(savedKey);
      } catch {
        // sessionStorage unavailable (private mode): fall through.
      }
      const savedVision = localStorage.getItem("ember-use-vision");
      if (savedVision === "0" || savedVision === "1") setUseVision(savedVision === "1");
      const savedCache = localStorage.getItem("ember-use-cache");
      if (savedCache === "0" || savedCache === "1") setUseCache(savedCache === "1");
      const savedSource = localStorage.getItem("ember-places-source");
      let initialSource: "live" | "showcase" = "live";
      try {
        const res = await fetch("/api/config");
        if (res.ok) {
          const config = (await res.json()) as {
            hasMetaKey: boolean;
            hasPlacesKey: boolean;
            fallbackVenueCount: number;
          };
          setServerConfig(config);
          initialSource = config.hasPlacesKey ? "live" : "showcase";
        }
      } catch {
        // Config probe failed: fall back to saved/default source.
      }
      if (savedSource === "live" || savedSource === "showcase") {
        initialSource = savedSource;
      } else {
        setPlacesSource(initialSource);
      }
      skipFirstSourceRef.current = true;
      void runFlow(people, PRESETS[0].vibe ?? "", (PRESETS[0].mustHaves ?? []).join(", "));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-run the flow automatically when the places source switches.
  useEffect(() => {
    if (skipFirstSourceRef.current) {
      skipFirstSourceRef.current = false;
      return;
    }
    void runFlow(people, vibe, mustHaves);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesSource]);

  const updatePerson = (id: string, patch: Partial<Person>) => {
    setPeople((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    setActivePreset("");
  };

  const removePerson = (id: string) => {
    if (people.length <= 2) return;
    setPeople((ps) => ps.filter((p) => p.id !== id));
  };

  const setAllCosting = (costing: Costing) => {
    setPeople((ps) => ps.map((p) => ({ ...p, costing })));
    setActivePreset("");
  };

  const removeMustHave = (tag: string) => {
    const tags = parseMustHaves(mustHaves).filter((t) => t !== tag);
    setMustHaves(tags.join(", "));
  };

  const commitMustHaveDraft = () => {
    const tag = mustHaveDraft.trim();
    if (!tag) return;
    const tags = [...parseMustHaves(mustHaves), tag];
    setMustHaves(tags.join(", "));
    setMustHaveDraft("");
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
      const nextVibe = builtIn.vibe ?? "";
      const nextMustHaves = (builtIn.mustHaves ?? []).join(", ");
      setPeople(next);
      setActivePreset(presetId);
      setVibe(nextVibe);
      setMustHaves(nextMustHaves);
      void runFlow(next, nextVibe, nextMustHaves);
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
      const nextVibe = fallback.vibe ?? "";
      const nextMustHaves = (fallback.mustHaves ?? []).join(", ");
      setPeople(next);
      setVibe(nextVibe);
      setMustHaves(nextMustHaves);
      void runFlow(next, nextVibe, nextMustHaves);
    }
  };

  const aiNewPreset = async () => {
    setPlanBusy(true);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(customMetaKey.trim() ? { "x-meta-api-key": customMetaKey.trim() } : {}),
        },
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
        headers: {
          "Content-Type": "application/json",
          ...(customMetaKey.trim() ? { "x-meta-api-key": customMetaKey.trim() } : {}),
        },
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
  const hasLiveMetaKey = customMetaKey.trim().length > 0 || Boolean(serverConfig?.hasMetaKey);
  const keyBadge = customMetaKey.trim()
    ? { label: "● Custom", className: "text-emerald-600 dark:text-emerald-400" }
    : serverConfig?.hasMetaKey
      ? { label: "● Live", className: "text-emerald-600 dark:text-emerald-400" }
      : { label: "● Missing", className: "text-amber-600 dark:text-amber-400" };
  const saveCustomKey = () => {
    const key = keyDraft.trim();
    if (key) {
      sessionStorage.setItem("ember-meta-key", key);
      setCustomMetaKey(key);
    }
    setKeyDraft("");
    setKeyEditorOpen(false);
  };
  const clearCustomKey = () => {
    sessionStorage.removeItem("ember-meta-key");
    setCustomMetaKey("");
    setKeyDraft("");
    setKeyEditorOpen(false);
  };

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

  const tagsOf = useCallback(
    (placeId: string): string[] => analyze?.stage1Scores.find((s) => s.placeId === placeId)?.matchedTags ?? [],
    [analyze],
  );

  const tagChips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of rankedCards) {
      for (const tag of tagsOf(v.placeId)) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    const activeTags = parseMustHaves(mustHaves);
    const prioritized: { tag: string; count: number }[] = [];
    for (const tag of activeTags) {
      const count = counts.get(tag) ?? 0;
      if (count >= 1 && !prioritized.some((c) => c.tag === tag)) {
        prioritized.push({ tag, count });
      }
    }
    const frequent = [...counts.entries()]
      .filter(([tag]) => !prioritized.some((c) => c.tag === tag))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag, count]) => ({ tag, count }));
    return [...prioritized, ...frequent].slice(0, 4);
  }, [rankedCards, tagsOf, mustHaves]);

  const filteredCards = useMemo(() => {
    if (filter === "saved") {
      return rankedCards.filter((v) => savedPlaces.has(v.placeId));
    }
    if (filter === "all") {
      return rankedCards;
    }
    return rankedCards.filter((v) => tagsOf(v.placeId).includes(filter));
  }, [rankedCards, filter, savedPlaces, tagsOf]);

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
        <div className={selectedVenue ? "flex min-w-0 flex-1 flex-col overflow-y-auto p-0" : "flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-4"}>
          {selectedVenue ? (
            <DetailSheet
              venue={selectedVenue}
              score={scoreOf(selectedVenue.placeId)}
              why={whyOf(selectedVenue.placeId)}
              isWinner={selectedVenue.placeId === analyze?.winner.placeId}
              people={people}
              matchedTags={tagsOf(selectedVenue.placeId)}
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

              <section className="flex flex-wrap items-center gap-1.5" aria-label="People">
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
                    <span className="flex items-center gap-1 text-neutral-500 dark:text-neutral-400">
                      <ModeIcon costing={person.costing} />
                      {person.timeMinutes}m
                    </span>
                  </button>
                ))}
              </section>

              {!editOpen && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="Vibe and must-haves summary">
                  {vibe.trim() || parseMustHaves(mustHaves).length > 0 ? (
                    <>
                      {vibe.trim() && (
                        <span className="min-w-0 truncate font-medium text-neutral-600 dark:text-neutral-300">{vibe}</span>
                      )}
                      {parseMustHaves(mustHaves).slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap dark:border-neutral-700 dark:bg-neutral-800"
                        >
                          {tag}
                        </span>
                      ))}
                      {parseMustHaves(mustHaves).length > 2 && (
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400">+{parseMustHaves(mustHaves).length - 2}</span>
                      )}
                    </>
                  ) : (
                    <span className="text-neutral-500 dark:text-neutral-400">Add vibe or edit people</span>
                  )}
                  <button
                    onClick={() => setEditOpen(true)}
                    className="ml-auto shrink-0 text-xs font-medium text-blue-600 underline-offset-2 transition hover:underline dark:text-blue-400"
                  >
                    Edit
                  </button>
                </div>
              )}

              {editOpen && (
                <section className="flex flex-col gap-2.5 rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700">
                  <div className="flex items-center gap-2 rounded-full border border-neutral-200 bg-white py-1 pr-2 pl-3 dark:border-white/15 dark:bg-[#292a2d]">
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-amber-500" width="16" height="16"><path d="M12 2.5c.8 3-1.2 4.6-2.4 6.2C8.3 10.4 7 11.8 7 14a5 5 0 0 0 10 0c0-1.2-.4-2.3-1-3.2-.3 1-.9 1.7-1.7 2.1.3-3.4-.6-7.4-2.3-10.4z"/></svg>
                    <input
                      value={vibe}
                      onChange={(e) => setVibe(e.target.value)}
                      placeholder="Lively dinner, patio bar, or cozy cafe…"
                      aria-label="Vibe"
                      className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {parseMustHaves(mustHaves).map((tag) => (
                      <span
                        key={tag}
                        className="flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 py-1 pr-1.5 pl-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-800"
                      >
                        {tag}
                        <button
                          onClick={() => removeMustHave(tag)}
                          aria-label={`Remove must-have ${tag}`}
                          className="flex h-4 w-4 items-center justify-center rounded-full text-[11px] leading-none text-neutral-400 hover:bg-neutral-200 hover:text-neutral-700 dark:hover:bg-neutral-700 dark:hover:text-neutral-200"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    <input
                      value={mustHaveDraft}
                      onChange={(e) => setMustHaveDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          commitMustHaveDraft();
                        }
                      }}
                      placeholder="+ Add must-have"
                      aria-label="Add must-have"
                      className="w-28 rounded-full border border-dashed border-neutral-300 bg-transparent px-2.5 py-1 text-xs outline-none placeholder:text-neutral-400 focus:border-neutral-500 dark:border-neutral-600 dark:placeholder:text-neutral-500"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-neutral-500 dark:text-neutral-400">Everyone:</span>
                    {COSTING_LABELS.map((c) => {
                      const allMatch = people.every((p) => p.costing === c.value);
                      return (
                        <button
                          key={c.value}
                          onClick={() => setAllCosting(c.value)}
                          aria-pressed={allMatch}
                          className={`flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium transition ${
                            allMatch
                              ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900"
                              : "border-neutral-200 text-neutral-600 hover:border-neutral-400 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-neutral-500"
                          }`}
                        >
                          <ModeIcon costing={c.value} />
                          {c.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-col divide-y divide-neutral-100 dark:divide-neutral-800">
                    {people.map((person, i) => {
                      const expanded = expandedPersonId === person.id;
                      return (
                        <div key={person.id} className="py-1.5">
                          <div className="flex items-center gap-2">
                            <span
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                              style={{ backgroundColor: PERSON_COLORS[i % PERSON_COLORS.length] }}
                            >
                              {String.fromCharCode(65 + i)}
                            </span>
                            <input
                              value={person.name ?? ""}
                              onChange={(e) => updatePerson(person.id, { name: e.target.value })}
                              placeholder="Name"
                              aria-label="Person name"
                              className="w-20 shrink-0 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-sm font-medium outline-none hover:border-neutral-300 focus:border-neutral-400 dark:hover:border-neutral-600 dark:focus:border-neutral-500"
                            />
                            <PersonAutocomplete
                              label={person.label}
                              onSelect={(details) => updatePerson(person.id, details)}
                            />
                            <button
                              onClick={() => setExpandedPersonId(expanded ? null : person.id)}
                              aria-expanded={expanded}
                              aria-label={`Edit ${person.name || person.label} travel mode`}
                              className="flex shrink-0 items-center gap-1 rounded-full border border-neutral-200 px-2 py-1 text-xs font-medium text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
                            >
                              <ModeIcon costing={person.costing} />
                              {person.timeMinutes}m
                              <span aria-hidden className={`text-[10px] text-neutral-400 transition-transform ${expanded ? "rotate-180" : ""}`}>⌄</span>
                            </button>
                            <button
                              onClick={() => removePerson(person.id)}
                              disabled={people.length <= 2}
                              className="shrink-0 text-xs text-neutral-400 hover:text-red-600 disabled:opacity-30 disabled:hover:text-neutral-400"
                              aria-label={`Remove ${person.label || "person"}`}
                            >
                              ✕
                            </button>
                          </div>
                          {expanded && (
                            <div className="mt-1.5 flex items-center gap-1.5 pl-8">
                              {COSTING_LABELS.map((c) => (
                                <button
                                  key={c.value}
                                  onClick={() => updatePerson(person.id, { costing: c.value })}
                                  aria-pressed={person.costing === c.value}
                                  className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                    person.costing === c.value
                                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                                      : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
                                  }`}
                                >
                                  <ModeIcon costing={c.value} />
                                  {c.label}
                                </button>
                              ))}
                              <input
                                type="range"
                                min={5}
                                max={45}
                                value={person.timeMinutes}
                                onChange={(e) => updatePerson(person.id, { timeMinutes: Number(e.target.value) })}
                                className="ml-auto w-28 accent-orange-600"
                                aria-label={`${person.label} travel time 5 to 45 minutes`}
                              />
                              <span className="w-8 shrink-0 text-xs font-medium">{person.timeMinutes}m</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                      onClick={addPerson}
                      disabled={people.length >= 12}
                      className="flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900 disabled:opacity-40 dark:text-neutral-300 dark:hover:text-white"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></svg>
                      Add person
                    </button>
                    <button
                      onClick={() => { setEditOpen(false); void runFlow(people, vibe, mustHaves); }}
                      disabled={running}
                      className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-400"
                    >
                      {running ? STAGE_LABEL[stage] || "Running…" : "Done"}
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
                        ...tagChips.map((c) => ({ id: c.tag, label: `${c.tag} ${c.count}` })),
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
                                <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                  {Math.round(score.score)}% match
                                  {tagsOf(v.placeId).slice(0, 2).map((tag) => (
                                    <span key={tag} className="font-normal text-neutral-500 dark:text-neutral-400"> · {tag}</span>
                                  ))}
                                </p>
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
          <div className="absolute top-3 left-3 z-40 flex max-w-[min(100%-72px,860px)] items-center gap-1.5 overflow-x-auto rounded-full bg-white/90 p-1.5 shadow-lg backdrop-blur dark:bg-neutral-900/90">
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
          <div className="absolute top-3 right-3 z-40 flex items-center gap-2">
            <button
              onClick={() => setSettingsOpen((v) => !v)}
              aria-label="Settings"
              aria-expanded={settingsOpen}
              className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-lg backdrop-blur hover:bg-white dark:bg-[#202124]/90 dark:hover:bg-[#202124]"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="7" x2="20" y2="7" /><circle cx="9" cy="7" r="2.2" fill="currentColor" stroke="none" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" fill="currentColor" stroke="none" /><line x1="4" y1="17" x2="20" y2="17" /><circle cx="7" cy="17" r="2.2" fill="currentColor" stroke="none" /></svg>
              {hasLiveMetaKey && (
                <span aria-hidden className="absolute top-1 right-1 h-2 w-2 rounded-full bg-emerald-500" />
              )}
            </button>
            <button
              onClick={() => setTheme(baseTheme === "dark" ? "light" : "dark")}
              aria-label={baseTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-lg backdrop-blur hover:bg-white dark:bg-[#202124]/90 dark:hover:bg-[#202124]"
            >
              {baseTheme === "dark" ? (
                <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>
              ) : (
                <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
              )}
            </button>
          </div>
          {settingsOpen && (
            <>
              <button aria-label="Close settings" className="fixed inset-0 z-40 cursor-default" onClick={() => setSettingsOpen(false)} />
              <div className="absolute top-14 right-3 z-50 w-72 rounded-2xl border border-neutral-200 bg-white/95 p-3.5 shadow-2xl backdrop-blur dark:border-white/15 dark:bg-[#202124]/95">
                <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Appearance</p>
                <div className="mt-1.5 flex rounded-xl bg-neutral-100 p-1 dark:bg-white/10" role="group" aria-label="Appearance">
                  <button
                    onClick={() => setTheme("light")}
                    aria-pressed={baseTheme === "light"}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${baseTheme === "light" ? "bg-white shadow-sm dark:bg-[#292a2d]" : "text-neutral-500 dark:text-neutral-400"}`}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>
                    Light
                  </button>
                  <button
                    onClick={() => setTheme("dark")}
                    aria-pressed={baseTheme === "dark"}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${baseTheme === "dark" ? "bg-white shadow-sm dark:bg-[#292a2d]" : "text-neutral-500 dark:text-neutral-400"}`}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
                    Dark
                  </button>
                </div>

                <p className="mt-4 text-xs font-semibold text-neutral-500 dark:text-neutral-400">Places data</p>
                <div className="mt-1.5 flex flex-col gap-1.5">
                  <button
                    onClick={() => setPlacesSource("live")}
                    aria-pressed={placesSource === "live"}
                    disabled={serverConfig != null && !serverConfig.hasPlacesKey}
                    className={`rounded-xl border p-2.5 text-left transition ${placesSource === "live" ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/40" : "border-neutral-200 dark:border-white/10"} ${serverConfig != null && !serverConfig.hasPlacesKey ? "cursor-not-allowed opacity-50" : "hover:border-neutral-400 dark:hover:border-white/30"}`}
                  >
                    <span className="text-sm font-medium">Live Google Places</span>
                    <span className="block text-xs text-neutral-500 dark:text-neutral-400">Worldwide · real photos &amp; reviews</span>
                    {serverConfig != null && !serverConfig.hasPlacesKey && (
                      <span className="block text-[11px] text-amber-600 dark:text-amber-400">No server key</span>
                    )}
                  </button>
                  <button
                    onClick={() => setPlacesSource("showcase")}
                    aria-pressed={placesSource === "showcase"}
                    className={`rounded-xl border p-2.5 text-left transition ${placesSource === "showcase" ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/40" : "border-neutral-200 hover:border-neutral-400 dark:border-white/10 dark:hover:border-white/30"}`}
                  >
                    <span className="text-sm font-medium">Miami Showcase</span>
                    <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                      {serverConfig?.fallbackVenueCount ?? 111} curated Greater Miami &amp; South FL venues (zero key)
                    </span>
                  </button>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-neutral-500 dark:text-neutral-400"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></svg>
                    <span className="flex-1">512px photo vision</span>
                    <input type="checkbox" checked={useVision} onChange={(e) => setUseVision(e.target.checked)} className="h-4 w-4 shrink-0 accent-emerald-600" />
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-neutral-500 dark:text-neutral-400"><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5" /><path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" /></svg>
                    <span className="flex-1">Local disk cache ($0 repeat)</span>
                    <input type="checkbox" checked={useCache} onChange={(e) => setUseCache(e.target.checked)} className="h-4 w-4 shrink-0 accent-emerald-600" />
                  </label>
                </div>

                <button
                  onClick={() => setKeyEditorOpen((v) => !v)}
                  aria-expanded={keyEditorOpen}
                  className="mt-4 flex w-full items-center gap-2 border-t border-neutral-200 pt-3 text-left text-sm dark:border-white/10"
                >
                  <span aria-hidden>🔑</span>
                  <span className="flex-1 font-medium">Meta API key</span>
                  <span className={`text-xs font-medium ${keyBadge.className}`}>{keyBadge.label}</span>
                </button>
                {keyEditorOpen && (
                  <div className="mt-2 flex flex-col gap-1.5">
                    <input
                      type="password"
                      value={keyDraft}
                      onChange={(e) => setKeyDraft(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") saveCustomKey(); }}
                      placeholder="Paste Meta API key (session only)"
                      aria-label="Custom Meta API key"
                      autoComplete="off"
                      className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs dark:border-neutral-600 dark:bg-neutral-800"
                    />
                    <div className="flex gap-1.5">
                      <button
                        onClick={saveCustomKey}
                        disabled={!keyDraft.trim()}
                        className="flex-1 rounded-full bg-neutral-900 py-1.5 text-xs font-semibold text-white disabled:opacity-40 dark:bg-white dark:text-neutral-900"
                      >
                        Save
                      </button>
                      <button
                        onClick={clearCustomKey}
                        disabled={!customMetaKey.trim()}
                        className="flex-1 rounded-full border border-neutral-300 py-1.5 text-xs font-semibold disabled:opacity-40 dark:border-neutral-600"
                      >
                        Clear
                      </button>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Stored in session only — never saved to disk.</p>
                  </div>
                )}
              </div>
            </>
          )}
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
          </div>
          {/* Sibling of the z-0 isolated map container: always above every map pane/pin. */}
          <ReceiptPill />
          <div className="absolute bottom-4 left-4 z-30 flex items-center gap-2">
            <button
              onClick={() => setTheme((prev) => (prev === "satellite" ? baseTheme : "satellite"))}
              aria-pressed={theme === "satellite"}
              aria-label="Toggle satellite layer"
              className="flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border border-neutral-200 bg-white/90 text-neutral-600 shadow-lg backdrop-blur hover:bg-white dark:border-white/10 dark:bg-[#202124]/90 dark:text-neutral-300 dark:hover:bg-[#202124]"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2 2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" /></svg>
              <span className="text-[8px] leading-none font-medium">Layers</span>
            </button>
            <div
              data-testid="map-legend"
              className="hidden items-center gap-3 rounded-full border border-neutral-200 bg-white/90 px-3 py-1.5 text-xs shadow-md backdrop-blur sm:flex dark:border-white/10 dark:bg-[#202124]/90 dark:text-neutral-200"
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
          </div>
        </main>
    </div>
  );
}
