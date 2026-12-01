"use client";

import { useMemo, useState } from "react";
import { EmberMap, type MapMode } from "@/components/EmberMap";
import { PRESETS, presetToPeople, personId } from "@/lib/presets";
import type { Costing, IsochroneResponse, Person } from "@/lib/types";

const COSTING_LABELS: { value: Costing; label: string }[] = [
  { value: "auto", label: "Drive" },
  { value: "bicycle", label: "Bike" },
  { value: "pedestrian", label: "Walk" },
];

export default function Page() {
  const [people, setPeople] = useState<Person[]>(() => presetToPeople(PRESETS[0]));
  const [activePreset, setActivePreset] = useState<string>(PRESETS[0].id);
  const [mode, setMode] = useState<MapMode>("light");
  const [result, setResult] = useState<IsochroneResponse | null>(null);
  const [showPartial, setShowPartial] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      { id: personId(ps.length), label: `Person ${ps.length + 1}`, lat: 25.82, lng: -80.19, costing: "auto", timeMinutes: 20 },
    ]);
    setResult(null);
  };

  const applyPreset = (presetId: string) => {
    const preset = PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setPeople(presetToPeople(preset));
    setActivePreset(presetId);
    setResult(null);
    setShowPartial(false);
  };

  const findSpot = async () => {
    setLoading(true);
    setError(null);
    setShowPartial(false);
    try {
      const res = await fetch("/api/isochrone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origins: people }),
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
                  <input
                    value={person.label}
                    onChange={(e) => updatePerson(person.id, { label: e.target.value })}
                    className="min-w-0 flex-1 rounded border border-neutral-300 px-2 py-1 text-sm"
                    aria-label="Person label"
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
                <div className="mt-1.5 flex gap-1.5">
                  <label className="flex items-center gap-1 text-[11px] text-neutral-500">
                    Lat
                    <input
                      type="number"
                      step="0.0001"
                      value={person.lat}
                      onChange={(e) => updatePerson(person.id, { lat: Number(e.target.value) })}
                      className="w-24 rounded border border-neutral-200 px-1 py-0.5"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-[11px] text-neutral-500">
                    Lng
                    <input
                      type="number"
                      step="0.0001"
                      value={person.lng}
                      onChange={(e) => updatePerson(person.id, { lng: Number(e.target.value) })}
                      className="w-24 rounded border border-neutral-200 px-1 py-0.5"
                    />
                  </label>
                </div>
              </div>
            ))}
          </section>

          <button
            onClick={findSpot}
            disabled={loading || people.length === 0}
            className="rounded-full bg-orange-600 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-500 disabled:opacity-50"
          >
            {loading ? "Computing…" : "Find our spot"}
          </button>

          {error && (
            <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{error}</p>
          )}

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
