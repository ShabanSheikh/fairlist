import { query } from "@/lib/db";

export async function listSources() {
  return query<{
    id: string;
    slug: string;
    domain: string;
    enabled: boolean;
    paused: boolean;
    review_status: string;
    last_reviewed_at: string | null;
    freshness_hours: number;
  }>(
    `SELECT id, slug, domain, enabled, paused, review_status::text AS review_status,
            last_reviewed_at, freshness_hours
     FROM sources ORDER BY domain`,
  );
}

export async function setSourcePaused(sourceId: string, paused: boolean) {
  await query(`UPDATE sources SET paused = $2, updated_at = now() WHERE id = $1::uuid`, [
    sourceId,
    paused,
  ]);
}

export async function recentCrawlRuns(limit = 20) {
  return query(
    `
    SELECT cr.id, cr.source_id, cr.started_at, cr.finished_at, cr.status,
           cr.pages_fetched, cr.jobs_seen, cr.jobs_created, cr.jobs_updated,
           cr.jobs_closed, cr.error_summary, s.slug AS source_slug
    FROM crawl_runs cr
    INNER JOIN sources s ON s.id = cr.source_id
    ORDER BY cr.started_at DESC
    LIMIT $1
  `,
    [limit],
  );
}

export async function staleVacancyRate(): Promise<number> {
  const row = await query<{ rate: string | null }>(
    `
    SELECT
      CASE WHEN COUNT(*) = 0 THEN 0
      ELSE ROUND(100.0 * SUM(CASE WHEN status = 'stale' THEN 1 ELSE 0 END) / COUNT(*), 2)
      END AS rate
    FROM canonical_vacancies
    `,
  );
  return Number(row[0]?.rate ?? 0);
}

export async function failedCrawlCount(): Promise<number> {
  const row = await query<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM crawl_runs WHERE status = 'failed' AND started_at > now() - interval '7 days'`,
  );
  return row[0]?.total ?? 0;
}

export async function reportedJobs(limit = 50) {
  return query(
    `
    SELECT jr.id, jr.reason, jr.details, jr.created_at,
           cv.title, cv.employer_name, cv.id AS vacancy_id
    FROM job_reports jr
    INNER JOIN canonical_vacancies cv ON cv.id = jr.vacancy_id
    ORDER BY jr.created_at DESC
    LIMIT $1
  `,
    [limit],
  );
}

export async function listOptOuts() {
  return query(
    `SELECT id, domain, url_pattern, reason, created_at FROM opt_outs ORDER BY created_at DESC`,
  );
}

export async function listDiscoveredDomains() {
  return query(
    `SELECT id, domain, found_via, review_status::text AS review_status, created_at
     FROM discovered_domains ORDER BY created_at DESC LIMIT 100`,
  );
}