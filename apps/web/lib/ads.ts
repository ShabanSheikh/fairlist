export type AdPlacement = "search" | "job_detail";

export function adsEnabled(): boolean {
  return (
    process.env.ADS_ENABLED === "true" ||
    process.env.NEXT_PUBLIC_ADS_ENABLED === "true"
  );
}

export function adsRequireConsent(): boolean {
  return (
    process.env.ADS_REQUIRE_CONSENT !== "false" &&
    process.env.NEXT_PUBLIC_ADS_REQUIRE_CONSENT !== "false"
  );
}

export function adSlotId(placement: AdPlacement): string | null {
  if (!adsEnabled()) return null;
  if (placement === "search") {
    return process.env.ADS_SLOT_SEARCH || null;
  }
  return null;
}

export function adProvider(): string | null {
  if (!adsEnabled()) return null;
  return process.env.ADS_PROVIDER || null;
}