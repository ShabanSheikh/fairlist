import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { ReturnVisitMetric } from "@/components/ReturnVisitMetric";
import { t } from "@/lib/i18n";

export default function HomePage() {
  return (
  <>
      <ReturnVisitMetric />
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent-soft via-transparent to-transparent" />
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
          <div>
            <p className="font-display text-sm uppercase tracking-[0.2em] text-accent">
              {t("brand")}
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
              Find vacancies worldwide — apply where employers publish them.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-ink-muted">{t("tagline")}</p>
            <div className="mt-8">
              <SearchBar size="hero" />
            </div>
            <p className="mt-6 text-sm text-ink-muted">
              No sign-up required. Ads off by default.{" "}
              <Link href="/privacy" className="text-accent hover:underline">
                Privacy-first
              </Link>
              .
            </p>
          </div>
          <div
            className="relative min-h-[280px] rounded-3xl border border-border bg-surface-elevated shadow-card"
            aria-hidden
          >
            <div className="absolute inset-6 rounded-2xl border border-border/50 bg-gradient-to-tr from-teal-900/40 to-slate-900/20" />
            <div className="absolute bottom-10 left-10 right-10 rounded-xl border border-border bg-surface/80 p-4 backdrop-blur">
              <p className="font-display text-2xl text-ink">{t("brand")}</p>
              <p className="mt-1 text-sm text-ink-muted">
                One search. Original apply links. Verified freshness.
              </p>
            </div>
          </div>
        </div>
      </section>
  </>
  );
}