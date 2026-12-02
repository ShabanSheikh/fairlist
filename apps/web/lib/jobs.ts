import { query, queryOne } from "@/lib/db";
import {
  buildSearchQuery,
  mergeSearchQuery,
  parseSearchParams,
  type SearchParams,
} from "@/lib/search";
import { formatSalary, buildMatchExplanation } from "@/lib/salary";
import { validateApplyUrl } from "@/lib/url-safety";

export type JobListItem = {
  id: string;
  title: string;
  employerName: string;
  locationLabel: string;
  salaryLabel: string;
  employerPublishedAt: string | null;
  lastVerifiedAt: string | null;
  firstSeenAt: string | null;
  sourceDomain: string;
  matchExplanation: string;
  applyPath: string;
  workplace: string;
};

export type JobDetail = JobListItem & {
  descriptionSummary: string | null;
  status: string;
  applyState: string;
  applyUrl: string;
  sourceSlug: string;
  syndicationRights: boolean;
  permittedFields: string[];
  category: string | null;
  visa: string;
  worldwide: string;
  relocation: string;
  listingId: string;
  originalUrl: string;
};

function locationLabel(row: {
  city: string | null;
  region: string | null;
  country_code: string | null;
}): string {
  const parts = [row.city, row.region, row.country_code].filter(Boolean);
  return parts.length ? parts.join(", ") : "Location not specified";
}

export async function searchJobs(
  raw: Record<string, string | string[] | undefined>,
): Promise<{ items: JobListItem[]; total: number; filters: SearchParams }> {
  const filters = parseSearchParams(raw);
  const built = buildSearchQuery(filters);
  const { countSql, listSql } = mergeSearchQuery(built);

  const countParams = built.params.slice(0, built.whereParamCount);
  const [countRow] = await query<{ total: number }>(countSql, countParams);
  const total = countRow?.total ?? 0;

  const rows = await query<{
    id: string;
    title: string;
    employer_name: string;
    country_code: string | null;
    region: string | null;
    city: string | null;
    workplace: string;
    salary_min: string | null;
    salary_max: string | null;
    salary_currency: string | null;
    salary_period: string | null;
    salary_disclosed: boolean;
    employer_published_at: string | null;
    first_seen_at: string | null;
    last_verified_at: string | null;
    visa_sponsorship: string;
    required_skills: string[];
    preferred_skills: string[];
    source_domain: string;
    apply_state: string;
  }>(listSql, built.params);

  const items: JobListItem[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    employerName: row.employer_name,
    locationLabel: locationLabel(row),
    salaryLabel: formatSalary({
      min: row.salary_min ? Number(row.salary_min) : null,
      max: row.salary_max ? Number(row.salary_max) : null,
      currency: row.salary_currency,
      period: row.salary_period,
      disclosed: row.salary_disclosed,
    }),
    employerPublishedAt: row.employer_published_at,
    firstSeenAt: row.first_seen_at,
    lastVerifiedAt: row.last_verified_at,
    sourceDomain: row.source_domain,
    matchExplanation: buildMatchExplanation({
      country: row.country_code,
      workplace: row.workplace,
      visa: row.visa_sponsorship,
      skills: [...row.required_skills, ...row.preferred_skills],
    }),
    applyPath:
      row.apply_state === "open"
        ? `/jobs/${row.id}/apply`
        : `/jobs/${row.id}`,
    workplace: row.workplace,
  }));

  return { items, total, filters };
}

export async function getJobById(id: string): Promise<JobDetail | null> {
  const row = await queryOne<{
    id: string;
    title: string;
    employer_name: string;
    description_summary: string | null;
    status: string;
    country_code: string | null;
    region: string | null;
    city: string | null;
    workplace: string;
    category: string | null;
    salary_min: string | null;
    salary_max: string | null;
    salary_currency: string | null;
    salary_period: string | null;
    salary_disclosed: boolean;
    employer_published_at: string | null;
    first_seen_at: string | null;
    last_verified_at: string | null;
    visa_sponsorship: string;
    worldwide_eligibility: string;
    relocation: string;
    required_skills: string[];
    preferred_skills: string[];
    listing_id: string;
    apply_url: string;
    apply_state: string;
    original_url: string;
    source_domain: string;
    source_slug: string;
    syndication_rights: boolean;
    permitted_display_fields: string[];
    approved_apply_hosts: string[];
  }>(
    `
    SELECT
      cv.id,
      cv.title,
      cv.employer_name,
      cv.description_summary,
      cv.status::text AS status,
      cv.country_code,
      cv.region,
      cv.city,
      cv.workplace::text AS workplace,
      cv.category,
      cv.salary_min,
      cv.salary_max,
      cv.salary_currency,
      cv.salary_period,
      cv.salary_disclosed,
      cv.employer_published_at,
      cv.first_seen_at,
      cv.last_verified_at,
      cv.visa_sponsorship::text AS visa_sponsorship,
      cv.worldwide_eligibility::text AS worldwide_eligibility,
      cv.relocation::text AS relocation,
      cv.required_skills,
      cv.preferred_skills,
      sl.id AS listing_id,
      sl.apply_url,
      sl.apply_state::text AS apply_state,
      sl.original_url,
      s.domain AS source_domain,
      s.slug AS source_slug,
      s.syndication_rights,
      s.permitted_display_fields,
      s.approved_apply_hosts
    FROM canonical_vacancies cv
    INNER JOIN source_listings sl ON sl.canonical_id = cv.id AND sl.is_primary = true
    INNER JOIN sources s ON s.id = sl.source_id
    WHERE cv.id = $1::uuid
    ORDER BY sl.last_verified_at DESC NULLS LAST
    LIMIT 1
    `,
    [id],
  );

  if (!row) return null;

  return {
    id: row.id,
    title: row.title,
    employerName: row.employer_name,
    descriptionSummary: row.description_summary,
    status: row.status,
    locationLabel: locationLabel(row),
    salaryLabel: formatSalary({
      min: row.salary_min ? Number(row.salary_min) : null,
      max: row.salary_max ? Number(row.salary_max) : null,
      currency: row.salary_currency,
      period: row.salary_period,
      disclosed: row.salary_disclosed,
    }),
    employerPublishedAt: row.employer_published_at,
    firstSeenAt: row.first_seen_at,
    lastVerifiedAt: row.last_verified_at,
    sourceDomain: row.source_domain,
    matchExplanation: buildMatchExplanation({
      country: row.country_code,
      workplace: row.workplace,
      visa: row.visa_sponsorship,
      skills: [...row.required_skills, ...row.preferred_skills],
    }),
    applyPath:
      row.apply_state === "open" ? `/jobs/${row.id}/apply` : `/jobs/${row.id}`,
    workplace: row.workplace,
    applyState: row.apply_state,
    applyUrl: row.apply_url,
    sourceSlug: row.source_slug,
    syndicationRights: row.syndication_rights,
    permittedFields: row.permitted_display_fields ?? [],
    category: row.category,
    visa: row.visa_sponsorship,
    worldwide: row.worldwide_eligibility,
    relocation: row.relocation,
    listingId: row.listing_id,
    originalUrl: row.original_url,
  };
}

export async function resolveApplyRedirect(
  jobId: string,
): Promise<
  | { kind: "redirect"; url: string }
  | { kind: "closed" }
  | { kind: "invalid" }
  | { kind: "not_found" }
> {
  const row = await queryOne<{
    apply_url: string;
    apply_state: string;
    status: string;
    approved_apply_hosts: string[];
  }>(
    `
    SELECT sl.apply_url, sl.apply_state::text AS apply_state, cv.status::text AS status,
           s.approved_apply_hosts
    FROM canonical_vacancies cv
    INNER JOIN source_listings sl ON sl.canonical_id = cv.id AND sl.is_primary = true
    INNER JOIN sources s ON s.id = sl.source_id
    WHERE cv.id = $1::uuid
    LIMIT 1
    `,
    [jobId],
  );

  if (!row) return { kind: "not_found" };
  if (row.status !== "active" || row.apply_state !== "open") {
    return { kind: "closed" };
  }

  const hosts = Array.isArray(row.approved_apply_hosts)
    ? row.approved_apply_hosts.map(String)
    : [];
  const validation = validateApplyUrl(row.apply_url, hosts);
  if (!validation.ok) {
    return { kind: "invalid" };
  }
  return { kind: "redirect", url: validation.href };
}

export async function countActiveByCountry(code: string): Promise<number> {
  const row = await queryOne<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM canonical_vacancies
     WHERE status = 'active' AND country_code = $1`,
    [code.toUpperCase()],
  );
  return row?.total ?? 0;
}

export async function countActiveByCategory(slug: string): Promise<number> {
  const row = await queryOne<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM canonical_vacancies
     WHERE status = 'active' AND category = $1`,
    [slug],
  );
  return row?.total ?? 0;
}

export async function listSitemapJobs(): Promise<
  { id: string; updated_at: string }[]
> {
  return query(
    `SELECT id, updated_at FROM canonical_vacancies WHERE status = 'active' ORDER BY updated_at DESC LIMIT 50000`,
  );
}

export async function listSitemapCountries(): Promise<string[]> {
  const rows = await query<{ country_code: string }>(
    `SELECT DISTINCT country_code FROM canonical_vacancies
     WHERE status = 'active' AND country_code IS NOT NULL`,
  );
  return rows.map((r) => r.country_code);
}

export async function listSitemapCategories(): Promise<string[]> {
  const rows = await query<{ category: string }>(
    `SELECT DISTINCT category FROM canonical_vacancies
     WHERE status = 'active' AND category IS NOT NULL`,
  );
  return rows.map((r) => r.category);
}

export function jobPostingJsonLd(job: JobDetail, baseUrl: string): object | null {
  if (job.status !== "active" || !job.syndicationRights) {
    return null;
  }
  const allowed = new Set(job.permittedFields);
  if (!allowed.has("title") || !allowed.has("employer")) {
    return null;
  }
  const posting: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    hiringOrganization: {
      "@type": "Organization",
      name: job.employerName,
    },
    datePosted: job.employerPublishedAt ?? undefined,
    validThrough: undefined,
    identifier: job.id,
    url: `${baseUrl}/jobs/${job.id}`,
  };
  if (allowed.has("description_summary") && job.descriptionSummary) {
    posting.description = job.descriptionSummary;
  }
  if (allowed.has("location")) {
    posting.jobLocation = {
      "@type": "Place",
      address: job.locationLabel,
    };
  }
  if (
    allowed.has("salary") &&
    job.salaryLabel !== "Salary undisclosed"
  ) {
    posting.baseSalary = job.salaryLabel;
  }
  return posting;
}