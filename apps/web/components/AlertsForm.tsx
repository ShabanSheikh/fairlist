"use client";

import { FormEvent, useState } from "react";

export function AlertsForm() {
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: fd.get("email"),
        query: { q: fd.get("q") || undefined },
      }),
    });
    setStatus(res.ok ? "ok" : "err");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-surface-elevated p-5">
      <label className="block text-sm">
        <span className="text-ink-muted">Email</span>
        <input
          name="email"
          type="email"
          required
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
        />
      </label>
      <label className="block text-sm">
        <span className="text-ink-muted">Search keywords</span>
        <input name="q" className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" />
      </label>
      <button type="submit" className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-slate-950">
        Request verification email
      </button>
      {status === "ok" && (
        <p className="text-sm text-accent">Check your inbox for the verification link.</p>
      )}
      {status === "err" && <p className="text-sm text-red-300">Could not create subscription.</p>}
    </form>
  );
}