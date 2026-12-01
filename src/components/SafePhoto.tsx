"use client";

import { useState } from "react";

interface Props {
  photoName: string;
  name: string;
  width: number;
  className?: string;
  tileClassName?: string;
  onError?: () => void;
}

/** Renders a proxied venue photo; falls back to an initials tile, never a black box. */
export function SafePhoto({ photoName, name, width, className, tileClassName, onError }: Props) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded bg-neutral-200 text-lg font-bold text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400 ${tileClassName ?? ""}`}
        aria-label={name}
      >
        {name.slice(0, 1).toUpperCase()}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/place-photo?name=${encodeURIComponent(photoName)}&w=${width}`}
      alt={name}
      className={className}
      onError={() => {
        setFailed(true);
        onError?.();
      }}
    />
  );
}
