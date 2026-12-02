import { z } from "zod";

export const skillModes = ["required", "preferred", "any"] as const;
export const sortModes = ["relevance", "newest", "verified"] as const;

export const searchParamsSchema = z.object({
  q: z.string().optional(),
  country: z.string().optional(),
  region: z.string().optional(),
  city: z.string().optional(),
  category: z.string().optional(),
  workplace: z.enum(["remote", "hybrid", "onsite", "unspecified"]).optional(),
  residence: z.string().optional(),
  worldwide: z.enum(["yes", "no", "unspecified"]).optional(),
  relocation: z.enum(["yes", "no", "unspecified"]).optional(),
  visa: z.enum(["yes", "no", "unspecified"]).optional(),
  profession: z.string().optional(),
  employer: z.string().optional(),
  skill: z.string().optional(),
  skill_mode: z.enum(skillModes).optional().default("any"),
  experience_min: z.coerce.number().int().nonnegative().optional(),
  seniority: z.string().optional(),
  ad_lang: z.string().optional(),
  work_lang: z.string().optional(),
  employment_type: z.string().optional(),
  salary_disclosed: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  posted_after: z.string().optional(),
  include_unspecified: z
    .enum(["true", "false"])
    .optional()
    .default("true")
    .transform((v) => v !== "false"),
  sort: z.enum(sortModes).optional().default("relevance"),
  page: z.coerce.number().int().positive().optional().default(1),
});

export type SearchParams = z.infer<typeof searchParamsSchema>;

export type BuiltSearchQuery = {
  where: string[];
  params: unknown[];
  whereParamCount: number;
  orderBy: string;
  limit: number;
  offset: number;
};

const PAGE_SIZE = 20;

export function parseSearchParams(
  input: Record<string, string | string[] | undefined>,
): SearchParams {
  const flat: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(input)) {
    flat[key] = Array.isArray(value) ? value[0] : value;
  }
  return searchParamsSchema.parse(flat);
}

function pushIlike(
  where: string[],
  params: unknown[],
  column: string,
  value: string | undefined,
): void {
  if (!value?.trim()) return;
  params.push(`%${value.trim()}%`);
  where.push(`${column} ILIKE $${params.length}`);
}

function pushExact(
  where: string[],
  params: unknown[],
  column: string,
  value: string | undefined,
): void {
  if (!value?.trim()) return;
  params.push(value.trim());
  where.push(`${column} = $${params.length}`);
}

function pushTernary(
  where: string[],
  params: unknown[],
  column: string,
  value: "yes" | "no" | "unspecified" | undefined,
  includeUnspecified: boolean,
): void {
  if (!value) return;
  if (value === "unspecified") {
    if (!includeUnspecified) {
      params.push("unspecified");
      where.push(`${column} <> $${params.length}`);
    }
    return;
  }
  params.push(value);
  where.push(`${column} = $${params.length}::ternary`);
}

export function buildSearchQuery(filters: SearchParams): BuiltSearchQuery {
  const where: string[] = [
    `cv.status = 'active'`,
    `sl.status = 'active'`,
    `sl.is_primary = true`,
    `s.enabled = true`,
    `s.paused = false`,
    `s.review_status = 'approved'`,
  ];
  const params: unknown[] = [];

  pushIlike(where, params, "cv.title", filters.q);
  pushIlike(where, params, "cv.employer_name", filters.employer);

  pushExact(where, params, "cv.country_code", filters.country);
  pushIlike(where, params, "cv.region", filters.region);
  pushIlike(where, params, "cv.city", filters.city);
  pushExact(where, params, "cv.category", filters.category);
  pushExact(where, params, "cv.profession", filters.profession);
  pushExact(where, params, "cv.seniority", filters.seniority);
  pushExact(where, params, "cv.ad_language", filters.ad_lang);
  pushExact(where, params, "cv.working_language", filters.work_lang);
  pushExact(where, params, "cv.employment_type", filters.employment_type);

  if (filters.workplace) {
    if (filters.workplace === "unspecified" && !filters.include_unspecified) {
      where.push(`cv.workplace <> 'unspecified'`);
    } else if (filters.workplace !== "unspecified") {
      params.push(filters.workplace);
      where.push(`cv.workplace = $${params.length}::workplace_type`);
    }
  }

  pushTernary(
    where,
    params,
    "cv.worldwide_eligibility",
    filters.worldwide,
    filters.include_unspecified,
  );
  pushTernary(
    where,
    params,
    "cv.relocation",
    filters.relocation,
    filters.include_unspecified,
  );
  pushTernary(
    where,
    params,
    "cv.visa_sponsorship",
    filters.visa,
    filters.include_unspecified,
  );

  if (filters.residence) {
    params.push(filters.residence.trim().toUpperCase());
    where.push(`$${params.length} = ANY(cv.residence_eligibility)`);
  }

  if (filters.skill?.trim()) {
    const skill = filters.skill.trim().toLowerCase();
    params.push(skill);
    const idx = params.length;
    if (filters.skill_mode === "required") {
      where.push(`$${idx} = ANY(SELECT LOWER(unnest(cv.required_skills)))`);
    } else if (filters.skill_mode === "preferred") {
      where.push(`$${idx} = ANY(SELECT LOWER(unnest(cv.preferred_skills)))`);
    } else {
      where.push(
        `($${idx} = ANY(SELECT LOWER(unnest(cv.required_skills))) OR $${idx} = ANY(SELECT LOWER(unnest(cv.preferred_skills))))`,
      );
    }
  }

  if (filters.experience_min != null) {
    params.push(filters.experience_min);
    where.push(
      `(cv.experience_years_min IS NULL OR cv.experience_years_min <= $${params.length})`,
    );
  }

  if (filters.salary_disclosed === true) {
    where.push(`cv.salary_disclosed = true`);
  } else if (filters.salary_disclosed === false) {
    where.push(`cv.salary_disclosed = false`);
  }

  if (filters.posted_after) {
    const d = new Date(filters.posted_after);
    if (!Number.isNaN(d.getTime())) {
      params.push(d.toISOString());
      where.push(
        `(cv.employer_published_at IS NULL OR cv.employer_published_at >= $${params.length}::timestamptz)`,
      );
    }
  }

  const page = filters.page ?? 1;
  const offset = (page - 1) * PAGE_SIZE;
  const whereParamCount = params.length;

  let orderBy: string;
  switch (filters.sort) {
    case "newest":
      orderBy = `COALESCE(cv.employer_published_at, cv.first_seen_at) DESC NULLS LAST`;
      break;
    case "verified":
      orderBy = `cv.last_verified_at DESC NULLS LAST, cv.first_seen_at DESC`;
      break;
    case "relevance":
    default:
      if (filters.q?.trim()) {
        params.push(filters.q.trim());
        orderBy = `GREATEST(similarity(cv.title, $${params.length}), similarity(cv.employer_name, $${params.length})) DESC, cv.last_verified_at DESC NULLS LAST`;
      } else {
        orderBy = `cv.last_verified_at DESC NULLS LAST, cv.first_seen_at DESC`;
      }
  }

  return {
    where,
    params,
    whereParamCount,
    orderBy,
    limit: PAGE_SIZE,
    offset,
  };
}

export const SEARCH_BASE_FROM = `
  FROM canonical_vacancies cv
  INNER JOIN source_listings sl ON sl.canonical_id = cv.id
  INNER JOIN sources s ON s.id = sl.source_id
`;

export function searchCountSql(where: string[]): { sql: string; params: unknown[] } {
  const built = { where, params: [] as unknown[] };
  // params filled by caller — re-export pattern via merge in jobs.ts
  return {
    sql: `SELECT COUNT(DISTINCT cv.id)::int AS total ${SEARCH_BASE_FROM} WHERE ${where.join(" AND ")}`,
    params: built.params,
  };
}

export function mergeSearchQuery(built: BuiltSearchQuery): {
  countSql: string;
  listSql: string;
} {
  const whereClause = built.where.join(" AND ");
  const countSql = `SELECT COUNT(DISTINCT cv.id)::int AS total ${SEARCH_BASE_FROM} WHERE ${whereClause}`;
  const listSql = `
    SELECT DISTINCT ON (cv.id)
      cv.id,
      cv.title,
      cv.employer_name,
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
      cv.required_skills,
      cv.preferred_skills,
      sl.id AS listing_id,
      sl.apply_url,
      sl.apply_state::text AS apply_state,
      s.domain AS source_domain,
      s.slug AS source_slug
    ${SEARCH_BASE_FROM}
    WHERE ${whereClause}
    ORDER BY cv.id, sl.last_verified_at DESC NULLS LAST
  `;
  const wrapped = `
    SELECT * FROM (${listSql}) sub
    ORDER BY ${built.orderBy
      .replace(/cv\./g, "sub.")
      .replace(/similarity\(cv\./g, "similarity(sub.")}
    LIMIT ${built.limit} OFFSET ${built.offset}
  `;
  return { countSql, listSql: wrapped };
}

export { PAGE_SIZE as SEARCH_PAGE_SIZE };