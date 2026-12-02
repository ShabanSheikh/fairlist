-- FairList schema — transactional vacancy lifecycle
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

CREATE TYPE review_status AS ENUM (
  'discovered', 'pending_review', 'approved', 'rejected', 'needs_re_review'
);

CREATE TYPE vacancy_status AS ENUM (
  'active', 'closed', 'stale', 'suppressed', 'quarantined'
);

CREATE TYPE apply_state AS ENUM (
  'open', 'closed_source', 'unavailable', 'opted_out'
);

CREATE TYPE workplace_type AS ENUM (
  'remote', 'hybrid', 'onsite', 'unspecified'
);

CREATE TYPE ternary AS ENUM ('yes', 'no', 'unspecified');

CREATE TABLE sources (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT NOT NULL UNIQUE,
  domain          TEXT NOT NULL,
  paths           JSONB NOT NULL DEFAULT '[]'::jsonb,
  review_status   review_status NOT NULL DEFAULT 'discovered',
  terms_notes     TEXT,
  license_notes   TEXT,
  permitted_display_fields JSONB NOT NULL DEFAULT '["title","employer","location","salary","description_summary","apply_url"]'::jsonb,
  attribution     TEXT,
  approved_apply_hosts JSONB NOT NULL DEFAULT '[]'::jsonb,
  syndication_rights BOOLEAN NOT NULL DEFAULT false,
  commercial_use_cleared BOOLEAN NOT NULL DEFAULT false,
  rate_limit_rpm  INT NOT NULL DEFAULT 30,
  freshness_hours INT NOT NULL DEFAULT 72,
  last_reviewed_at TIMESTAMPTZ,
  removal_contact TEXT,
  robots_checked_at TIMESTAMPTZ,
  enabled         BOOLEAN NOT NULL DEFAULT false,
  paused          BOOLEAN NOT NULL DEFAULT false,
  discovery_notes TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT sources_enable_requires_clearance CHECK (
    NOT enabled OR (commercial_use_cleared AND review_status = 'approved')
  )
);

CREATE TABLE canonical_vacancies (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_name         TEXT NOT NULL,
  title                 TEXT NOT NULL,
  title_language        TEXT NOT NULL DEFAULT 'und',
  description_summary   TEXT,
  workplace             workplace_type NOT NULL DEFAULT 'unspecified',
  residence_eligibility TEXT[] NOT NULL DEFAULT '{}',
  worldwide_eligibility ternary NOT NULL DEFAULT 'unspecified',
  relocation            ternary NOT NULL DEFAULT 'unspecified',
  visa_sponsorship      ternary NOT NULL DEFAULT 'unspecified',
  profession            TEXT,
  category              TEXT,
  country_code          TEXT,
  region                TEXT,
  city                  TEXT,
  required_skills       TEXT[] NOT NULL DEFAULT '{}',
  preferred_skills      TEXT[] NOT NULL DEFAULT '{}',
  experience_years_min  INT,
  experience_years_max  INT,
  seniority             TEXT NOT NULL DEFAULT 'unspecified',
  ad_language           TEXT,
  working_language      TEXT,
  employment_type       TEXT,
  salary_min            NUMERIC(14,2),
  salary_max            NUMERIC(14,2),
  salary_currency       TEXT,
  salary_period         TEXT,
  salary_disclosed      BOOLEAN NOT NULL DEFAULT false,
  employer_published_at TIMESTAMPTZ,
  application_deadline  TIMESTAMPTZ,
  status                vacancy_status NOT NULL DEFAULT 'active',
  closed_at             TIMESTAMPTZ,
  closed_reason         TEXT,
  first_seen_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_verified_at      TIMESTAMPTZ,
  employer_requisition_key TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_vacancies_status ON canonical_vacancies (status);
CREATE INDEX idx_vacancies_country ON canonical_vacancies (country_code) WHERE status = 'active';
CREATE INDEX idx_vacancies_category ON canonical_vacancies (category) WHERE status = 'active';
CREATE INDEX idx_vacancies_title_trgm ON canonical_vacancies USING gin (title gin_trgm_ops);
CREATE INDEX idx_vacancies_employer_trgm ON canonical_vacancies USING gin (employer_name gin_trgm_ops);
CREATE INDEX idx_vacancies_verified ON canonical_vacancies (last_verified_at DESC NULLS LAST);
CREATE INDEX idx_vacancies_req_key ON canonical_vacancies (employer_name, employer_requisition_key)
  WHERE employer_requisition_key IS NOT NULL;

CREATE TABLE source_listings (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id             UUID NOT NULL REFERENCES sources(id),
  canonical_id          UUID NOT NULL REFERENCES canonical_vacancies(id) ON DELETE CASCADE,
  external_requisition_id TEXT,
  original_url          TEXT NOT NULL,
  apply_url             TEXT NOT NULL,
  apply_state           apply_state NOT NULL DEFAULT 'open',
  content_hash          TEXT,
  first_seen_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_verified_at      TIMESTAMPTZ,
  is_primary            BOOLEAN NOT NULL DEFAULT true,
  mirror_of_listing_id  UUID REFERENCES source_listings(id),
  status                vacancy_status NOT NULL DEFAULT 'active',
  field_provenance      JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (source_id, original_url)
);

CREATE INDEX idx_listings_canonical ON source_listings (canonical_id);
CREATE INDEX idx_listings_external ON source_listings (source_id, external_requisition_id);

CREATE TABLE crawl_runs (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id          UUID NOT NULL REFERENCES sources(id),
  started_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at        TIMESTAMPTZ,
  status             TEXT NOT NULL DEFAULT 'running',
  pages_fetched      INT NOT NULL DEFAULT 0,
  jobs_seen          INT NOT NULL DEFAULT 0,
  jobs_created       INT NOT NULL DEFAULT 0,
  jobs_updated       INT NOT NULL DEFAULT 0,
  jobs_closed        INT NOT NULL DEFAULT 0,
  error_summary      TEXT,
  is_complete_snapshot BOOLEAN NOT NULL DEFAULT false,
  quarantine_reason  TEXT,
  worker_id          TEXT,
  heartbeat_at       TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE opt_outs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain      TEXT,
  url_pattern TEXT,
  reason      TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT opt_outs_target CHECK (domain IS NOT NULL OR url_pattern IS NOT NULL)
);

CREATE TABLE job_reports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vacancy_id  UUID NOT NULL REFERENCES canonical_vacancies(id) ON DELETE CASCADE,
  reason      TEXT NOT NULL,
  details     TEXT,
  ip_hash     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE operators (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ
);

CREATE TABLE alert_subscriptions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT NOT NULL,
  email_verified  BOOLEAN NOT NULL DEFAULT false,
  verify_token    TEXT NOT NULL UNIQUE,
  unsub_token     TEXT NOT NULL UNIQUE,
  query_json      JSONB NOT NULL,
  query_fingerprint TEXT NOT NULL,
  last_boundary_at TIMESTAMPTZ,
  last_sent_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (email, query_fingerprint)
);

CREATE TABLE alert_deliveries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES alert_subscriptions(id) ON DELETE CASCADE,
  vacancy_id      UUID NOT NULL REFERENCES canonical_vacancies(id) ON DELETE CASCADE,
  sent_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (subscription_id, vacancy_id)
);

CREATE TABLE metrics_events (
  id          BIGSERIAL PRIMARY KEY,
  event_type  TEXT NOT NULL,
  props       JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE discovered_domains (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain        TEXT NOT NULL UNIQUE,
  found_via     TEXT,
  review_status review_status NOT NULL DEFAULT 'pending_review',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE schema_migrations (
  version     TEXT PRIMARY KEY,
  applied_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO schema_migrations (version) VALUES ('001_init');

-- Local fixture source — commercial use cleared for disposable test content only
INSERT INTO sources (
  slug, domain, paths, review_status, terms_notes, license_notes,
  attribution, approved_apply_hosts, syndication_rights, commercial_use_cleared,
  rate_limit_rpm, freshness_hours, last_reviewed_at, removal_contact,
  enabled, paused, discovery_notes
) VALUES (
  'local-fixture',
  'fixture-source',
  '["/feed.json","/jobs/"]'::jsonb,
  'approved',
  'Disposable local fixture for FairList CI and development. Not a real employer source.',
  'Test data owned by FairList project; safe for commercial product testing.',
  'Fixture Source (local)',
  '["fixture-source","127.0.0.1","localhost"]'::jsonb,
  true,
  true,
  120,
  24,
  now(),
  'ops@fairlist.local',
  true,
  false,
  'Seeded for lifecycle acceptance tests'
);
