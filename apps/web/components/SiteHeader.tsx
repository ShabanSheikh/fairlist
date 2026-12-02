import Link from "next/link";
import { t } from "@/lib/i18n";

export function SiteHeader() {
  return (
    <header className="border-b border-border/80 bg-surface/60 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl"
        >
          {t("brand")}
        </Link>
        <nav className="flex items-center gap-4 text-sm text-ink-muted" aria-label="Main">
          <Link href="/search" className="hover:text-accent">
            {t("search")}
          </Link>
          <Link href="/alerts" className="hover:text-accent">
            Alerts
          </Link>
          <Link href="/about" className="hover:text-accent">
            About
          </Link>
        </nav>
      </div>
    </header>
  );
}