"use client";

import { useEffect, useState } from "react";
import { adsEnabled, adsRequireConsent, adSlotId } from "@/lib/ads";

type Props = {
  placement: "search" | "job_detail";
};

export function AdSlot({ placement }: Props) {
  const [consent, setConsent] = useState(false);

  useEffect(() => {
    if (!adsRequireConsent()) setConsent(true);
    else setConsent(localStorage.getItem("fairlist_ad_consent") === "1");
  }, []);

  if (!adsEnabled() || !consent) {
    return null;
  }

  const slot = adSlotId(placement);
  if (!slot) {
    return (
      <aside
        aria-label="Advertisement placeholder"
        className="min-h-[90px] rounded-lg border border-dashed border-border bg-surface/30 p-4 text-center text-xs text-ink-muted"
      >
        Ad slot ({placement}) — no provider configured
      </aside>
    );
  }

  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={slot}
      className="min-h-[90px] rounded-lg border border-border bg-surface/30 p-4 text-center text-xs text-ink-muted"
    >
      Advertisement
    </aside>
  );
}