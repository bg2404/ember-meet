"use client";

import { useEffect, useRef, useState } from "react";
import type { AutocompleteSuggestion } from "@/lib/types";

interface Props {
  label: string;
  onSelect: (details: { label: string; lat: number; lng: number }) => void;
}

export function PersonAutocomplete({ label, onSelect }: Props) {
  const [query, setQuery] = useState(label);
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setQuery(label);
  }, [label]);

  const search = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const token = sessionToken ?? crypto.randomUUID();
    if (!sessionToken) setSessionToken(token);
    debounceRef.current = setTimeout(() => {
      fetch("/api/autocomplete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: value, sessionToken: token }),
      })
        .then((r) => r.json())
        .then((d) => {
          setSuggestions(d.suggestions ?? []);
          setOpen(true);
        })
        .catch(() => setSuggestions([]));
    }, 300);
  };

  const pick = async (s: AutocompleteSuggestion) => {
    setOpen(false);
    setSuggestions([]);
    setSessionToken(null);
    const res = await fetch("/api/place-details", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placeId: s.placeId }),
    });
    const details = (await res.json()) as { label?: string; name?: string; lat?: number; lng?: number; error?: string };
    if (res.ok && details.lat != null && details.lng != null) {
      onSelect({ label: details.name ?? s.name, lat: details.lat, lng: details.lng });
    }
  };

  return (
    <div className="relative min-w-0 flex-1">
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          if (e.target.value.trim().length >= 2) search(e.target.value);
          else setSuggestions([]);
        }}
        onFocus={() => suggestions.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="w-full min-w-0 rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
        aria-label="Search person's place"
        placeholder="Search a place…"
      />
      {open && suggestions.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
          {suggestions.map((s) => (
            <li key={s.placeId}>
              <button
                className="block w-full px-2 py-1.5 text-left text-xs text-neutral-800 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(s)}
              >
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
