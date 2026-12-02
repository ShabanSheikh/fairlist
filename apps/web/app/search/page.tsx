import { Suspense } from "react";
import { SearchBar } from "@/components/SearchBar";
import { SearchFilters } from "@/components/SearchFilters";
import { SearchResultList } from "@/components/SearchResultList";
import { Pagination } from "@/components/Pagination";
import { SavedSearches } from "@/components/SavedSearches";
import { AdSlot } from "@/components/AdSlot";
import { searchJobs } from "@/lib/jobs";
import { SEARCH_PAGE_SIZE } from "@/lib/search";
import { recordMetric } from "@/lib/metrics";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function SearchContent({ searchParams }: Props) {
  const sp = await searchParams;
  try {
    const { items, total, filters } = await searchJobs(sp);
    const event =
      total > 0 ? "search_with_results" : ("zero_results" as const);
    await recordMetric(event, {
      total,
      sort: filters.sort,
      has_query: Boolean(filters.q),
    }).catch(() => {});

    const totalPages = Math.max(1, Math.ceil(total / SEARCH_PAGE_SIZE));
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      const val = Array.isArray(v) ? v[0] : v;
      if (val) qs.set(k, val);
    }
    qs.delete("page");
    const baseParams = qs.toString();
    const hrefForSaved = baseParams ? `/search?${baseParams}` : "/search";

    return (
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-4">
          <Suspense fallback={null}>
            <SearchFilters />
          </Suspense>
          <SavedSearches currentHref={hrefForSaved} />
        </aside>
        <div>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="font-display text-2xl font-semibold text-ink">{t("search")}</h1>
              <p className="text-sm text-ink-muted">
                {total.toLocaleString()} {total === 1 ? "vacancy" : "vacancies"}
              </p>
            </div>
            <SearchBar defaultQuery={filters.q ?? ""} />
          </div>
          <AdSlot placement="search" />
          {items.length === 0 ? (
            <p className="rounded-xl border border-border bg-surface/50 p-8 text-center text-ink-muted">
              {t("noResults")}
            </p>
          ) : (
            <>
              <SearchResultList jobs={items} />
              <div className="mt-8">
                <Pagination
                  page={filters.page ?? 1}
                  totalPages={totalPages}
                  baseParams={baseParams}
                />
              </div>
            </>
          )}
        </div>
      </div>
    );
  } catch {
    return (
      <p className="rounded-xl border border-border bg-surface/50 p-8 text-ink-muted">
        Search is temporarily unavailable. Check database connectivity.
      </p>
    );
  }
}

export default function SearchPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense fallback={<p className="text-ink-muted">{t("loading")}</p>}>
        <SearchContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}