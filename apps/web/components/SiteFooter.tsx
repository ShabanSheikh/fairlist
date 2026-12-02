import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border/60 bg-surface/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-ink-muted sm:flex-row sm:justify-between sm:px-6">
        <p>© {new Date().getFullYear()} FairList. Public vacancies only; apply on source sites.</p>
        <div className="flex gap-4">
          <Link href="/privacy" className="hover:text-accent">
            Privacy
          </Link>
          <Link href="/about" className="hover:text-accent">
            Removal contact
          </Link>
        </div>
      </div>
    </footer>
  );
}