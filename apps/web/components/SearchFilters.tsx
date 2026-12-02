"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent } from "react";

export function SearchFilters() {
  const router = useRouter();
  const params = useSearchParams();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of fd.entries()) {
      if (typeof value !== "string") continue;
      if (key === "strict") continue;
      if (!value.trim()) next.delete(key);
      else next.set(key, value.trim());
    }
    next.set(
      "include_unspecified",
      fd.get("strict") === "on" ? "false" : "true",
    );
    next.delete("page");
    router.push(`/search?${next.toString()}`);
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3 rounded-xl border border-border bg-surface/50 p-4 text-sm">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-ink-muted">Country</span>
          <input
            name="country"
            defaultValue={params.get("country") ?? ""}
            className="rounded-lg border border-border bg-surface-elevated px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-ink-muted">Category</span>
          <input
            name="category"
            defaultValue={params.get("category") ?? ""}
            className="rounded-lg border border-border bg-surface-elevated px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-ink-muted">Workplace</span>
          <select
            name="workplace"
            defaultValue={params.get("workplace") ?? ""}
            className="rounded-lg border border-border bg-surface-elevated px-3 py-2"
          >
            <option value="">Any</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-ink-muted">Visa sponsorship</span>
          <select
            name="visa"
            defaultValue={params.get("visa") ?? ""}
            className="rounded-lg border border-border bg-surface-elevated px-3 py-2"
          >
            <option value="">Any</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-ink-muted">Sort</span>
          <select
            name="sort"
            defaultValue={params.get("sort") ?? "relevance"}
            className="rounded-lg border border-border bg-surface-elevated px-3 py-2"
          >
            <option value="relevance">Relevance</option>
            <option value="newest">Newest</option>
            <option value="verified">Recently verified</option>
          </select>
        </label>
        <label className="flex items-center gap-2 pt-6">
          <input
            type="checkbox"
            name="strict"
            defaultChecked={params.get("include_unspecified") === "false"}
            className="h-4 w-4"
          />
          <span>Strict filters (exclude unspecified)</span>
        </label>
      </div>
      <button
        type="submit"
        className="rounded-lg border border-border px-4 py-2 text-ink hover:border-accent"
      >
        Apply filters
      </button>
    </form>
  );
}