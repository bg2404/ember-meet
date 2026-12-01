"use client";

import { useEffect, useState } from "react";
import type { VenueResult } from "@/app/api/places/route";
import type { Person } from "@/lib/types";
import { PERSON_COLORS } from "./EmberMap";

interface Props {
  venue: VenueResult;
  score: { score: number; oneLine: string } | null;
  why: string | null;
  isWinner: boolean;
  people: Person[];
  matchedTags?: string[];
  personColors?: string[];
  onClose: () => void;
  saved?: boolean;
  onToggleSaved?: (placeId: string) => void;
}

const TRAVELMODE: Record<string, string> = { auto: "driving", bicycle: "bicycling", pedestrian: "walking" };

function priceLabel(level?: string): string {
  if (!level) return "";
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

function PaperPlaneIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" className={className}>
      <path d="M2 21l21-9L2 3v7l15 2-15 2z" />
    </svg>
  );
}

function BookmarkIcon({ filled }: { filled: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3h12v18l-6-4.5L6 21z" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="6" r="3" />
      <circle cx="18" cy="18" r="3" />
      <path d="M8.6 10.6l6.8-3.6M8.6 13.4l6.8 3.6" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.4 2.6 3.6 5.7 3.6 9S14.4 18.4 12 21c-2.4-2.6-3.6-5.7-3.6-9S9.6 5.6 12 3z" />
    </svg>
  );
}

function MapPinIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-neutral-400">
      <path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function DirectionsPlaneIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
      <path d="M2 21l21-9L2 3v7l15 2-15 2z" />
    </svg>
  );
}

export function DetailSheet({ venue, score, why, isWinner, people, matchedTags, personColors, onClose, saved, onToggleSaved }: Props) {
  const colors = personColors ?? PERSON_COLORS;
  // Hero renders instantly from the search photo; details append extras.
  const [photos, setPhotos] = useState<string[]>([venue.photoName].filter(Boolean) as string[]);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setIndex(0);
    setFailed(new Set());
    setCopied(false);
    setPhotos([venue.photoName].filter(Boolean) as string[]);
    fetch("/api/place-details", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placeId: venue.placeId }),
    })
      .then((r) => r.json())
      .then((d: { photoNames?: string[] }) => {
        const extras = (d.photoNames ?? []).filter((n) => n !== venue.photoName);
        if (extras.length === 0) return;
        setPhotos(() =>
          [venue.photoName, ...extras].filter((n): n is string => Boolean(n)).slice(0, 8),
        );
      })
      .catch(() => undefined);
  }, [venue.placeId, venue.photoName]);

  const copyInvite = async () => {
    const lines = [
      `Meetup: ${venue.name}`,
      venue.formattedAddress ? `Where: ${venue.formattedAddress}` : null,
      ...venue.travelMinutes.map(
        (t) => `${t.label}: ${t.minutes != null ? `${Math.round(t.minutes)} min` : "no route"}`,
      ),
      `Maps: https://www.google.com/maps/search/?api=1&query=${venue.lat},${venue.lng}&query_place_id=${venue.placeId}`,
    ].filter(Boolean) as string[];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const destination = `${venue.lat},${venue.lng}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${venue.lat},${venue.lng}&query_place_id=${venue.placeId}`;

  const timed = venue.travelMinutes.filter((t) => t.minutes != null);
  const rounded = timed.map((t) => Math.round(t.minutes!));
  const minVal = rounded.length > 0 ? Math.min(...rounded) : null;
  const maxVal = rounded.length > 0 ? Math.max(...rounded) : null;
  const spread = minVal != null && maxVal != null ? maxVal - minVal : null;
  const maxBarMinutes = maxVal ?? 1;
  const worstEntry = timed.length > 0
    ? timed.reduce((a, b) => ((b.minutes! > a.minutes! ? b : a)))
    : null;
  const worstPerson = worstEntry ? (people.find((p) => p.id === worstEntry.personId) ?? people[0]) : (people[0] ?? null);
  const worstPersonName = worstPerson
    ? (worstPerson.name || worstEntry?.label || worstPerson.label)
    : (worstEntry?.label ?? "");

  const starCount = venue.rating ? Math.round(venue.rating) : 0;
  const price = priceLabel(venue.priceLevel);
  void isWinner;

  return (
    <div className="flex h-full flex-col">
      <div className="relative h-52 w-full bg-neutral-900">
        {photos.length > 0 && photos[index] && !failed.has(photos[index]) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={photos[index]}
            src={`/api/place-photo?name=${encodeURIComponent(photos[index])}&w=${index === 0 ? 512 : 800}`}
            alt={venue.name}
            className="h-full w-full object-cover"
            onError={() => {
              const name = photos[index];
              setFailed((prev) => new Set(prev).add(name));
              const remaining = photos.filter((p, i) => i !== index && !failed.has(p) && p !== name);
              setIndex(remaining.length > 0 ? photos.indexOf(remaining[0]) : index);
            }}
          />
        )}
        {photos.length > 0 && failed.has(photos[index]) && (
          <div className="flex h-full w-full items-center justify-center bg-neutral-800 text-3xl font-bold text-neutral-400">
            {venue.name.slice(0, 1).toUpperCase()}
          </div>
        )}
        {photos.length === 0 && (
          <div className="flex h-full w-full items-center justify-center bg-neutral-800 text-3xl font-bold text-neutral-400">
            {venue.name.slice(0, 1).toUpperCase()}
          </div>
        )}

        <button
          onClick={onClose}
          className="absolute top-3 left-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80"
          aria-label="Back to all places"
        >
          {"←"}
        </button>
        <button
          onClick={() => onToggleSaved?.(venue.placeId)}
          className="absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80"
          aria-label={saved ? "Unsave this place" : "Save this place"}
          aria-pressed={saved}
        >
          <BookmarkIcon filled={Boolean(saved)} />
        </button>

        {photos.length > 1 && (
          <>
            <button
              onClick={() => setIndex((i) => (i - 1 + photos.length) % photos.length)}
              className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-black/60 px-2 py-1 text-white hover:bg-black/80"
              aria-label="Previous photo"
            >
              ‹
            </button>
            <button
              onClick={() => setIndex((i) => (i + 1) % photos.length)}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-black/60 px-2 py-1 text-white hover:bg-black/80"
              aria-label="Next photo"
            >
              ›
            </button>
          </>
        )}

        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 pt-6 pb-2.5">
          {score ? (
            <p className="line-clamp-2 text-[11px] leading-snug text-white">✦ {score.oneLine}</p>
          ) : (
            <span />
          )}
          <span className="shrink-0 rounded-full bg-black/50 px-2 py-0.5 text-[11px] text-white">
            {photos.length > 0 ? index + 1 : 1} / {photos.length > 0 ? photos.length : 1}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-6">
        <h3 className="text-lg font-bold tracking-tight">{venue.name}</h3>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-neutral-500 dark:text-neutral-400">
          {venue.rating ? (
            <>
              <span aria-hidden>
                {[0, 1, 2, 3, 4].map((s) => (
                  <span key={s} style={s < starCount ? { color: "#fbbc04" } : undefined} className={s < starCount ? "" : "text-neutral-300 dark:text-neutral-600"}>★</span>
                ))}
              </span>
              <span className="font-medium text-neutral-700 dark:text-neutral-200">{venue.rating.toFixed(1)}</span>
              <span>({venue.userRatingCount?.toLocaleString() ?? 0})</span>
              {price && <span>· {price}</span>}
            </>
          ) : (
            <span>No rating</span>
          )}
        </p>

        {venue.travelMinutes.length > 0 && (
          <div className="mt-3 rounded-xl border border-neutral-200/80 bg-neutral-50 p-3 dark:border-white/10 dark:bg-[#292a2d]">
            {minVal != null && maxVal != null && spread != null && (
              <p className="text-xs font-semibold">
                {minVal}–{maxVal} min · {spread} min spread · longest: {worstPersonName}
              </p>
            )}
            <ul className="mt-2 space-y-2">
              {venue.travelMinutes.map((t, i) => {
                const person = people.find((p) => p.id === t.personId) ?? people[i];
                const color = colors[i % colors.length] ?? "#888";
                const letter = String.fromCharCode(65 + i);
                const personName = person?.name || t.label;
                const neighborhood = person?.label && person.label !== personName ? person.label : (t.label !== personName ? t.label : null);
                const limit = person?.timeMinutes;
                const over = t.minutes != null && limit != null && Math.round(t.minutes) > limit;
                const widthPct = t.minutes != null && maxBarMinutes > 0 ? Math.min(100, (t.minutes / maxBarMinutes) * 100) : 0;
                return (
                  <li key={t.personId} className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      style={{ backgroundColor: color }}
                    >
                      {letter}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">
                        {personName}{neighborhood ? <span className="font-normal text-neutral-500 dark:text-neutral-400"> · {neighborhood}</span> : null}
                      </span>
                      <span className="mt-1 block h-1.5 w-full rounded-full bg-neutral-200 dark:bg-white/10">
                        <span
                          className="block h-full rounded-full"
                          style={{ width: `${widthPct}%`, backgroundColor: color }}
                        />
                      </span>
                    </span>
                    <span className={`shrink-0 text-xs font-semibold ${over ? "text-red-600 dark:text-red-400" : "text-neutral-700 dark:text-neutral-200"}`}>
                      {t.minutes != null ? `${Math.round(t.minutes)} min` : "no route"}
                    </span>
                    {person && (
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&origin=${person.lat},${person.lng}&destination=${destination}&travelmode=${TRAVELMODE[person.costing] ?? "driving"}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Directions for ${personName}`}
                        className="shrink-0 text-blue-600 hover:text-blue-800 dark:text-[#8ab4f8] dark:hover:text-white"
                      >
                        <DirectionsPlaneIcon />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {score && (
          <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 text-xs">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">{Math.round(score.score)}% match</span>
            {(matchedTags ?? []).map((tag) => (
              <span key={tag} className="text-neutral-600 dark:text-neutral-300">
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">✓</span> {tag}
              </span>
            ))}
          </p>
        )}

        <div className="mt-4 grid grid-cols-4 gap-2">
          <div className="flex flex-col items-center gap-1">
            {worstPerson ? (
              <a
                href={`https://www.google.com/maps/dir/?api=1&origin=${worstPerson.lat},${worstPerson.lng}&destination=${destination}&travelmode=${TRAVELMODE[worstPerson.costing] ?? "driving"}`}
                target="_blank"
                rel="noreferrer"
                aria-label="Directions"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1a73e8] text-white dark:bg-[#8ab4f8] dark:text-[#202124]"
              >
                <PaperPlaneIcon />
              </a>
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1a73e8] text-white dark:bg-[#8ab4f8] dark:text-[#202124]">
                <PaperPlaneIcon />
              </span>
            )}
            <span className="text-[11px] text-neutral-600 dark:text-neutral-300">Directions</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button
              onClick={() => onToggleSaved?.(venue.placeId)}
              aria-pressed={saved}
              aria-label={saved ? "Unsave this place" : "Save this place"}
              className={`flex h-10 w-10 items-center justify-center rounded-full border ${saved ? "border-red-500 text-red-500" : "border-neutral-300 text-neutral-600 dark:border-white/20 dark:text-neutral-300"}`}
            >
              <BookmarkIcon filled={Boolean(saved)} />
            </button>
            <span className="text-[11px] text-neutral-600 dark:text-neutral-300">Save</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button
              onClick={() => void copyInvite()}
              aria-label="Invite"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 text-neutral-600 dark:border-white/20 dark:text-neutral-300"
            >
              <ShareIcon />
            </button>
            <span className={`text-[11px] ${copied ? "font-medium text-emerald-600 dark:text-emerald-400" : "text-neutral-600 dark:text-neutral-300"}`}>{copied ? "Copied!" : "Invite"}</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="Maps"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 text-neutral-600 dark:border-white/20 dark:text-neutral-300"
            >
              <GlobeIcon />
            </a>
            <span className="text-[11px] text-neutral-600 dark:text-neutral-300">Maps</span>
          </div>
        </div>

        {why && (
          <div className="mt-4 rounded-xl border border-neutral-200/80 bg-neutral-50 p-3.5 dark:border-white/10 dark:bg-[#292a2d]">
            <p className="text-[11px] font-bold tracking-wider text-amber-600 uppercase dark:text-amber-400">
              ✦ Why Muse Ember picked this
            </p>
            <p className="mt-1 text-sm text-neutral-800 dark:text-neutral-200">{why}</p>
          </div>
        )}

        {venue.reviews && venue.reviews.length > 0 && (
          <div className="mt-4">
            <h4 className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
              Reviews ({venue.reviews.length})
            </h4>
            <ul className="mt-1 divide-y divide-neutral-200 dark:divide-white/10">
              {venue.reviews.slice(0, 3).map((review, i) => {
                const initial = (review.author?.trim()?.[0] ?? "?").toUpperCase();
                const filled = review.rating != null ? Math.round(review.rating) : 5;
                return (
                  <li key={i} className="flex gap-2.5 py-2.5">
                    <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-300 text-xs font-bold text-neutral-600 dark:bg-neutral-600 dark:text-neutral-200">
                      {initial}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold">{review.author ?? "Anonymous"}</span>
                      <span aria-hidden className="block text-xs leading-none">
                        {[0, 1, 2, 3, 4].map((s) => (
                          <span key={s} style={s < filled ? { color: "#fbbc04" } : undefined} className={s < filled ? "" : "text-neutral-300 dark:text-neutral-600"}>★</span>
                        ))}
                      </span>
                      <span className="mt-1 block text-xs leading-snug text-neutral-700 dark:text-neutral-300">
                        <span className="line-clamp-4">{review.text}</span>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="mt-4 divide-y divide-neutral-200 border-t border-neutral-200 pb-6 dark:divide-white/10 dark:border-white/10">
          {venue.formattedAddress && (
            <div className="flex items-center gap-2 py-2.5 text-sm">
              <MapPinIcon />
              <span className="text-neutral-700 dark:text-neutral-300">{venue.formattedAddress}</span>
            </div>
          )}
          <div className="flex items-center gap-2 py-2.5 text-sm">
            <span className="shrink-0 text-neutral-400"><GlobeIcon /></span>
            <a href={mapsUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline dark:text-[#8ab4f8]">
              Open in Google Maps
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
