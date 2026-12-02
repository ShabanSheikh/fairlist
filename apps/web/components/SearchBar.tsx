"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type Props = {
  defaultQuery?: string;
  size?: "hero" | "compact";
};

export function SearchBar({ defaultQuery = "", size = "compact" }: Props) {
  const router = useRouter();
  const [q, setQ] = useState(defaultQuery);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    router.push(`/search?${params.toString()}`);
  }

  const inputClass =
    size === "hero"
      ? "h-14 flex-1 rounded-xl border border-border bg-surface-elevated px-4 text-base text-ink placeholder:text-ink-muted"
      : "h-11 flex-1 rounded-lg border border-border bg-surface-elevated px-3 text-sm text-ink";

  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-xl flex-col gap-3 sm:flex-row">
      <label className="sr-only" htmlFor="search-q">
        Job search
      </label>
      <input
        id="search-q"
        name="q"
        className={inputClass}
        placeholder="Role, skill, or employer"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoComplete="off"
      />
      <button
        type="submit"
        className={
          size === "hero"
            ? "h-14 rounded-xl bg-accent px-6 font-medium text-slate-950 hover:brightness-105"
            : "h-11 rounded-lg bg-accent px-5 text-sm font-medium text-slate-950"
        }
      >
        Search
      </button>
    </form>
  );
}