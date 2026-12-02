import { redirect } from "next/navigation";
import { getOperatorSession } from "@/lib/auth";
import {
  listSources,
  recentCrawlRuns,
  staleVacancyRate,
  failedCrawlCount,
  reportedJobs,
  listOptOuts,
  listDiscoveredDomains,
} from "@/lib/operator-data";
import { SourcePauseButton } from "@/components/SourcePauseButton";
import { operatorLogoutAction } from "@/app/operator/actions";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OperatorDashboardPage() {
  const session = await getOperatorSession();
  if (!session.isLoggedIn) {
    redirect("/operator");
  }

  const [
    sources,
    crawls,
    staleRate,
    failedCrawls,
    reports,
    optOuts,
    domains,
  ] = await Promise.all([
    listSources().catch(() => []),
    recentCrawlRuns().catch(() => []),
    staleVacancyRate().catch(() => 0),
    failedCrawlCount().catch(() => 0),
    reportedJobs().catch(() => []),
    listOptOuts().catch(() => []),
    listDiscoveredDomains().catch(() => []),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-ink">Operator dashboard</h1>
          <p className="text-sm text-ink-muted">Signed in as {session.email}</p>
        </div>
        <form action={operatorLogoutAction}>
          <button type="submit" className="text-sm text-ink-muted hover:text-accent">
            Sign out
          </button>
        </form>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <Stat label="Stale vacancy rate" value={`${staleRate}%`} />
        <Stat label="Failed crawls (7d)" value={String(failedCrawls)} />
        <Stat label="Sources" value={String(sources.length)} />
      </section>

      <Section title="Sources">
        <ul className="space-y-2 text-sm">
          {sources.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface/40 px-3 py-2"
            >
              <span>
                {s.domain} <span className="text-ink-muted">({s.slug})</span>
                {s.paused && <span className="ml-2 text-amber-200">paused</span>}
              </span>
              <SourcePauseButton sourceId={s.id} paused={s.paused} slug={s.slug} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Crawl history">
        <table className="w-full text-left text-sm">
          <thead className="text-ink-muted">
            <tr>
              <th className="py-1">Source</th>
              <th>Status</th>
              <th>Started</th>
              <th>Jobs seen</th>
            </tr>
          </thead>
          <tbody>
            {crawls.map((c) => (
              <tr key={c.id as string} className="border-t border-border/60">
                <td className="py-2">{c.source_slug as string}</td>
                <td>{c.status as string}</td>
                <td>{formatDate(c.started_at as string)}</td>
                <td>{c.jobs_seen as number}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Reported jobs">
        <ul className="space-y-2 text-sm">
          {reports.map((r) => (
            <li key={r.id as string} className="border-b border-border/40 pb-2">
              <strong>{r.title as string}</strong> · {r.reason as string}
              <span className="block text-ink-muted">{formatDate(r.created_at as string)}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Opt-outs">
        <ul className="text-sm text-ink-muted">
          {optOuts.map((o) => (
            <li key={o.id as string}>
              {o.domain as string} {o.url_pattern as string} — {o.reason as string}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Discovered domains (review)">
        <ul className="text-sm">
          {domains.map((d) => (
            <li key={d.id as string}>
              {d.domain as string} · {d.review_status as string}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface/50 p-4">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-2xl text-ink">{value}</p>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-3 font-display text-lg text-ink">{title}</h2>
      {children}
    </section>
  );
}