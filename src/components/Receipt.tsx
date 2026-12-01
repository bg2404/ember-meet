"use client";

import { useEffect, useState } from "react";
import type { Receipt as ReceiptData } from "@/lib/llm";

export function isDevContext(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  const params = new URLSearchParams(window.location.search);
  return host === "localhost" || host === "127.0.0.1" || params.has("dev");
}

export function ReceiptPill() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<ReceiptData | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(isDevContext());
    if (!isDevContext()) return;
    const load = () =>
      fetch("/api/receipt")
        .then((r) => r.json())
        .then(setData)
        .catch(() => undefined);
    void load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!visible) return null;

  const totals = data?.totals;

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        className="absolute right-16 bottom-4 z-50 flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white/95 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-neutral-800 shadow-lg backdrop-blur dark:border-white/15 dark:bg-[#202124]/95 dark:text-neutral-100"
      >
        <span aria-hidden className="inline-block h-2 w-2 shrink-0 rounded-full bg-amber-500" />
        {data ? `$${data.spentUsd.toFixed(4)} · $${data.remainingUsd.toFixed(2)} left` : "Muse Ember $"}
      </button>
      {open && (
        <>
          <button
            aria-label="Close receipt"
            className="absolute inset-0 z-50 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-16 bottom-14 z-50 max-h-[70%] w-80 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-4 shadow-2xl dark:border-white/15 dark:bg-[#202124]">
            <h3 className="text-sm font-bold">Muse Ember receipt</h3>
            {data ? (
              <div className="mt-2 space-y-2 text-xs">
                <div className="flex justify-between font-semibold">
                  <span>Spent</span>
                  <span>${data.spentUsd.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Remaining of $10</span>
                  <span>${data.remainingUsd.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Prompt cache hit</span>
                  <span>{totals?.cacheHitPct.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Saved vs naive high-effort</span>
                  <span className="text-green-700 dark:text-green-400">{totals?.savingsPct.toFixed(0)}%</span>
                </div>
                <div className="flex justify-between">
                  <span>&lt;200K tier check</span>
                  <span className={totals?.under200K ? "text-green-700 dark:text-green-400" : "font-semibold text-red-600"}>
                    {totals ? `${totals.maxPromptTokens.toLocaleString()} max — ${totals.under200K ? "pass" : "FAIL"}` : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tokens (prompt / completion)</span>
                  <span>{totals?.promptTokens.toLocaleString()} / {totals?.completionTokens.toLocaleString()}</span>
                </div>
                <ul className="space-y-1 border-t border-neutral-100 pt-2 dark:border-neutral-800">
                  {data.calls.map((c, i) => (
                    <li key={i} className="flex justify-between gap-2">
                      <span className="truncate">{c.route}</span>
                      <span className="shrink-0 text-neutral-500 dark:text-neutral-400">
                        {c.promptTokens.toLocaleString()} tok · {c.cacheHitPct.toFixed(0)}% cache · ${c.costUsd.toFixed(4)}
                      </span>
                    </li>
                  ))}
                  {data.calls.length === 0 && <li className="text-neutral-500">No model calls yet.</li>}
                </ul>
              </div>
            ) : (
              <p className="mt-2 text-xs text-neutral-500">Loading…</p>
            )}
          </div>
        </>
      )}
    </>
  );
}
