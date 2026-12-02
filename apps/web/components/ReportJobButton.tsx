"use client";

import { useState } from "react";

type Props = { jobId: string };

export function ReportJobButton({ jobId }: Props) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "sent" | "error">("idle");

  async function submit(reason: string) {
    setStatus("idle");
    const res = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, reason }),
    });
    setStatus(res.ok ? "sent" : "error");
    if (res.ok) setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm text-ink-muted hover:text-accent"
      >
        Report
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-labelledby="report-title"
        >
          <div className="w-full max-w-md rounded-xl border border-border bg-surface-elevated p-5">
            <h3 id="report-title" className="font-display text-lg text-ink">
              Report this listing
            </h3>
            <p className="mt-1 text-sm text-ink-muted">
              Select a reason. No account required.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {["closed", "duplicate", "misleading", "opt_out", "other"].map((reason) => (
                <button
                  key={reason}
                  type="button"
                  className="rounded-lg border border-border px-3 py-2 text-left text-sm hover:border-accent"
                  onClick={() => submit(reason)}
                >
                  {reason.replace("_", " ")}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="mt-4 text-sm text-ink-muted"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            {status === "error" && (
              <p className="mt-2 text-sm text-red-300">Could not submit report.</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}