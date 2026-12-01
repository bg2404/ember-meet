"use client";

import { useEffect, useState } from "react";
import type { VenueResult } from "@/app/api/places/route";
import type { Person } from "@/lib/types";

interface Props {
  venue: VenueResult;
  score: { score: number; oneLine: string } | null;
  why: string | null;
  isWinner: boolean;
  people: Person[];
  onClose: () => void;
  saved?: boolean;
  onToggleSaved?: (placeId: string) => void;
}

const TRAVELMODE: Record<string, string> = { auto: "driving", bicycle: "bicycling", pedestrian: "walking" };

export function DetailSheet({ venue, score, why, isWinner, people, onClose, saved, onToggleSaved }: Props) {
  // Hero renders instantly from the search photo; details append extras.
  const [photos, setPhotos] = useState<string[]>([venue.photoName].filter(Boolean) as string[]);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const [directionPersonId, setDirectionPersonId] = useState<string>(people[0]?.id ?? "");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setIndex(0);
    setFailed(new Set());
    setCopied(false);
    setDirectionPersonId(people[0]?.id ?? "");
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const directionPerson = people.find((p) => p.id === directionPersonId);
  const destination = `${venue.lat},${venue.lng}`;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-2 dark:border-neutral-700">
        <button onClick={onClose} className="text-sm text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white">
          ← All places
        </button>
        <span className="flex items-center gap-1.5">
          {onToggleSaved && (
            <button
              onClick={() => onToggleSaved(venue.placeId)}
              aria-label={saved ? "Unsave this place" : "Save this place"}
              aria-pressed={saved}
              className={`text-lg leading-none ${saved ? "text-red-500" : "text-neutral-400 hover:text-red-400"}`}
            >
              {saved ? "♥" : "♡"}
            </button>
          )}
          {isWinner && (
            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-800 dark:bg-orange-900 dark:text-orange-200">
              TOP PICK
            </span>
          )}
        </span>
      </div>

      <div className="relative bg-neutral-900">
        {photos.length > 0 && photos[index] && !failed.has(photos[index]) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={photos[index]}
            src={`/api/place-photo?name=${encodeURIComponent(photos[index])}&w=${index === 0 ? 512 : 800}`}
            alt={venue.name}
            className="h-52 w-full object-cover"
            onError={() => {
              const name = photos[index];
              setFailed((prev) => new Set(prev).add(name));
              const remaining = photos.filter((p, i) => i !== index && !failed.has(p) && p !== name);
              setIndex(remaining.length > 0 ? photos.indexOf(remaining[0]) : index);
            }}
          />
        )}
        {photos.length > 0 && failed.has(photos[index]) && (
          <div className="flex h-52 w-full items-center justify-center bg-neutral-800 text-3xl font-bold text-neutral-400">
            {venue.name.slice(0, 1).toUpperCase()}
          </div>
        )}
        {photos.length > 1 && (
          <>
            <button
              onClick={() => setIndex((i) => (i - 1 + photos.length) % photos.length)}
              className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-black/60 px-2 py-1 text-white"
              aria-label="Previous photo"
            >
              ‹
            </button>
            <button
              onClick={() => setIndex((i) => (i + 1) % photos.length)}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-black/60 px-2 py-1 text-white"
              aria-label="Next photo"
            >
              ›
            </button>
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">
              {index + 1} / {photos.length}
            </span>
          </>
        )}
      </div>
      {score && (
        <p className="border-b border-neutral-100 px-4 py-2 text-xs text-neutral-600 italic dark:border-neutral-800 dark:text-neutral-300">
          Vision: {score.oneLine}
        </p>
      )}

      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-6">
        <h3 className="text-base font-bold">{venue.name}</h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {venue.rating ? `${venue.rating}★ (${venue.userRatingCount ?? 0} reviews)` : "No rating"}
          {venue.formattedAddress ? ` · ${venue.formattedAddress}` : ""}
        </p>

        {why && (
          <div className="mt-3 rounded-xl border border-neutral-200/80 bg-neutral-50 p-3 dark:border-white/10 dark:bg-[#292a2d]">
            <p className="text-[11px] font-bold tracking-wider text-amber-600 uppercase dark:text-amber-400">
              ✦ Why Muse Ember picked it
            </p>
            <p className="mt-1 text-sm text-neutral-800 dark:text-neutral-200">{why}</p>
          </div>
        )}

        {venue.reviews && venue.reviews.length > 0 && (
          <>
            <h4 className="mt-4 text-[11px] font-bold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
              What people say
            </h4>
            <ul className="mt-1.5 space-y-1.5">
              {venue.reviews.slice(0, 2).map((review, i) => (
                <li key={i} className="rounded-lg bg-neutral-50 p-2 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                  <span className="line-clamp-3 italic">“{review.text}”</span>
                  <span className="mt-0.5 block font-medium text-neutral-500 dark:text-neutral-400">
                    {review.rating != null ? `${review.rating}★` : ""}
                    {review.author ? ` · ${review.author}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}

        <h4 className="mt-4 text-[11px] font-bold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
          Travel fairness
        </h4>
        <ul className="mt-1.5 space-y-1.5">
          {venue.travelMinutes.map((t) => {
            const limit = people.find((p) => p.id === t.personId)?.timeMinutes;
            const over = t.minutes != null && limit != null && Math.round(t.minutes) > limit;
            return (
              <li key={t.personId} className="flex items-center justify-between text-sm">
                <span>{t.label}</span>
                <span className={over ? "font-semibold text-red-600 dark:text-red-400" : "text-green-700 dark:text-green-400"}>
                  {t.minutes != null ? `${Math.round(t.minutes)} min` : "no route"}
                  {limit != null && <span className="text-neutral-400"> / {limit} min budget</span>}
                </span>
              </li>
            );
          })}
        </ul>

        <h4 className="mt-4 text-[11px] font-bold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
          Directions
        </h4>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {people.map((p) => (
            <button
              key={p.id}
              onClick={() => setDirectionPersonId(p.id)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                directionPersonId === p.id
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
              }`}
            >
              {p.name || p.label}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          {directionPerson && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&origin=${directionPerson.lat},${directionPerson.lng}&destination=${destination}&travelmode=${TRAVELMODE[directionPerson.costing] ?? "driving"}`}
              target="_blank"
              rel="noreferrer"
              className="flex-1 rounded-full bg-neutral-900 py-2 text-center text-sm font-semibold whitespace-nowrap text-white dark:bg-white dark:text-neutral-900"
            >
              Directions · {directionPerson.name || directionPerson.label}
            </a>
          )}
          <button
            onClick={() => void copyInvite()}
            className="flex-1 rounded-full border border-orange-600 py-2 text-sm font-semibold whitespace-nowrap text-orange-700 dark:border-orange-500 dark:text-orange-400"
          >
            {copied ? "Copied!" : "Copy invite"}
          </button>
        </div>
      </div>
    </div>
  );
}
