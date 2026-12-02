"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "fairlist_saved_searches";

type Saved = { label: string; href: string; savedAt: string };

type Props = { currentHref?: string };

export function SavedSearches({ currentHref }: Props) {
  const [items, setItems] = useState<Saved[]>([]);

  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    try {
      setItems(JSON.parse(raw));
    } catch {
      setItems([]);
    }
  }, []);

  function saveCurrent() {
    if (!currentHref) return;
    const label =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("q") || "Saved search"
        : "Saved search";
    const next: Saved[] = [
      { label, href: currentHref, savedAt: new Date().toISOString() },
      ...items.filter((i) => i.href !== currentHref).slice(0, 9),
    ];
    setItems(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  }

  if (!currentHref && items.length === 0) return null;

  return (
    <section className="rounded-xl border border-border bg-surface/50 p-4" aria-label="Saved searches">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-ink">Saved searches</h2>
        {currentHref && (
          <button
            type="button"
            onClick={saveCurrent}
            className="text-xs text-accent hover:underline"
          >
            Save this search
          </button>
        )}
      </div>
      <ul className="space-y-1 text-sm">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="text-ink-muted hover:text-accent">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}