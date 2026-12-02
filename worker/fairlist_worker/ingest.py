from __future__ import annotations

import json
import logging
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any
from urllib.parse import urljoin, urlparse

from fairlist_worker import extract, robots
from fairlist_worker.config import Settings
from fairlist_worker.db import connection, execute, fetch_all, fetch_one, transaction
from fairlist_worker.http_client import SyncCrawlHttpClient

logger = logging.getLogger(__name__)


def _utcnow() -> datetime:
    return datetime.now(UTC)


def url_matches_opt_out(url: str, domain: str | None, pattern: str | None) -> bool:
    if domain and domain.lower() in (urlparse(url).hostname or "").lower():
        return True
    if pattern and pattern in url:
        return True
    return False


def find_listing(
    conn,
    source_id: str,
    vacancy: extract.NormalizedVacancy,
) -> dict | None:
    row = fetch_one(
        conn,
        """
        SELECT sl.*, cv.employer_requisition_key
        FROM source_listings sl
        JOIN canonical_vacancies cv ON cv.id = sl.canonical_id
        WHERE sl.source_id = %s AND sl.original_url = %s
        """,
        (source_id, vacancy.original_url),
    )
    if row:
        return row
    alt = extract.listing_match_key_alt(
        source_id, vacancy.external_requisition_id, vacancy.location_key()
    )
    if alt is None:
        return None
    return fetch_one(
        conn,
        """
        SELECT sl.*, cv.employer_requisition_key
        FROM source_listings sl
        JOIN canonical_vacancies cv ON cv.id = sl.canonical_id
        WHERE sl.source_id = %s
          AND sl.external_requisition_id = %s
          AND COALESCE(cv.country_code, '') = COALESCE(%s::text, '')
          AND COALESCE(cv.city, '') = COALESCE(%s::text, '')
        """,
        (source_id, vacancy.external_requisition_id, vacancy.country_code, vacancy.city),
    )


def mirror_host_allowed(listing_url: str, approved_hosts: list[str]) -> bool:
    host = extract.host_from_url(listing_url)
    if not approved_hosts:
        return True
    normalized = {h.lower() for h in approved_hosts}
    return host in normalized or any(host.endswith(f".{h}") for h in normalized)


def upsert_vacancy(conn, source_id: str, vacancy: extract.NormalizedVacancy, content_hash: str) -> tuple[str, bool, bool]:
    """Returns (listing_id, created, updated)."""
    existing = find_listing(conn, source_id, vacancy)
    now = _utcnow()
    fields = vacancy.to_canonical_fields()

    if existing:
        listing_id = str(existing["id"])
        canonical_id = str(existing["canonical_id"])
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE canonical_vacancies SET
                  employer_name = %s, title = %s, title_language = %s, description_summary = %s,
                  workplace = %s::workplace_type, residence_eligibility = %s,
                  worldwide_eligibility = %s::ternary, relocation = %s::ternary,
                  visa_sponsorship = %s::ternary,
                  profession = %s, category = %s, country_code = %s, region = %s, city = %s,
                  required_skills = %s, preferred_skills = %s,
                  experience_years_min = %s, experience_years_max = %s, seniority = %s,
                  ad_language = %s, working_language = %s, employment_type = %s,
                  salary_min = %s, salary_max = %s, salary_currency = %s, salary_period = %s,
                  salary_disclosed = %s, employer_published_at = %s, application_deadline = %s,
                  employer_requisition_key = %s, status = 'active',
                  last_verified_at = %s, updated_at = %s
                WHERE id = %s
                """,
                (
                    fields["employer_name"],
                    fields["title"],
                    fields["title_language"],
                    fields["description_summary"],
                    fields["workplace"],
                    fields["residence_eligibility"],
                    fields["worldwide_eligibility"],
                    fields["relocation"],
                    fields["visa_sponsorship"],
                    fields["profession"],
                    fields["category"],
                    fields["country_code"],
                    fields["region"],
                    fields["city"],
                    fields["required_skills"],
                    fields["preferred_skills"],
                    fields["experience_years_min"],
                    fields["experience_years_max"],
                    fields["seniority"],
                    fields["ad_language"],
                    fields["working_language"],
                    fields["employment_type"],
                    fields["salary_min"],
                    fields["salary_max"],
                    fields["salary_currency"],
                    fields["salary_period"],
                    fields["salary_disclosed"],
                    fields["employer_published_at"],
                    fields["application_deadline"],
                    fields["employer_requisition_key"],
                    now,
                    now,
                    canonical_id,
                ),
            )
            cur.execute(
                """
                UPDATE source_listings SET
                  external_requisition_id = %s,
                  apply_url = %s,
                  content_hash = %s,
                  last_seen_at = %s,
                  last_verified_at = %s,
                  status = 'active',
                  apply_state = 'open',
                  updated_at = %s
                WHERE id = %s
                """,
                (
                    vacancy.external_requisition_id,
                    vacancy.apply_url,
                    content_hash,
                    now,
                    now,
                    now,
                    listing_id,
                ),
            )
        return listing_id, False, True

    mirror_row = fetch_one(
        conn,
        """
        SELECT id, canonical_id, original_url
        FROM source_listings
        WHERE source_id = %s AND content_hash = %s
        ORDER BY first_seen_at ASC
        LIMIT 1
        """,
        (source_id, content_hash),
    )
    if mirror_row and mirror_row["original_url"] != vacancy.original_url:
        listing_id = str(uuid.uuid4())
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO source_listings (
                  id, source_id, canonical_id, external_requisition_id,
                  original_url, apply_url, content_hash,
                  first_seen_at, last_seen_at, last_verified_at,
                  is_primary, mirror_of_listing_id, status
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, false, %s, 'active')
                """,
                (
                    listing_id,
                    source_id,
                    str(mirror_row["canonical_id"]),
                    vacancy.external_requisition_id,
                    vacancy.original_url,
                    vacancy.apply_url,
                    content_hash,
                    now,
                    now,
                    now,
                    str(mirror_row["id"]),
                ),
            )
        return listing_id, True, False

    canonical_id = str(uuid.uuid4())
    listing_id = str(uuid.uuid4())
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO canonical_vacancies (
              id, employer_name, title, title_language, description_summary,
              workplace, residence_eligibility, worldwide_eligibility, relocation, visa_sponsorship,
              profession, category, country_code, region, city,
              required_skills, preferred_skills, experience_years_min, experience_years_max, seniority,
              ad_language, working_language, employment_type,
              salary_min, salary_max, salary_currency, salary_period, salary_disclosed,
              employer_published_at, application_deadline, employer_requisition_key,
              status, first_seen_at, last_verified_at
            ) VALUES (
              %s, %s, %s, %s, %s,
              %s::workplace_type, %s, %s::ternary, %s::ternary, %s::ternary,
              %s, %s, %s, %s, %s,
              %s, %s, %s, %s, %s,
              %s, %s, %s,
              %s, %s, %s, %s, %s,
              %s, %s, %s,
              'active', %s, %s
            )
            """,
            (
                canonical_id,
                fields["employer_name"],
                fields["title"],
                fields["title_language"],
                fields["description_summary"],
                fields["workplace"],
                fields["residence_eligibility"],
                fields["worldwide_eligibility"],
                fields["relocation"],
                fields["visa_sponsorship"],
                fields["profession"],
                fields["category"],
                fields["country_code"],
                fields["region"],
                fields["city"],
                fields["required_skills"],
                fields["preferred_skills"],
                fields["experience_years_min"],
                fields["experience_years_max"],
                fields["seniority"],
                fields["ad_language"],
                fields["working_language"],
                fields["employment_type"],
                fields["salary_min"],
                fields["salary_max"],
                fields["salary_currency"],
                fields["salary_period"],
                fields["salary_disclosed"],
                fields["employer_published_at"],
                fields["application_deadline"],
                fields["employer_requisition_key"],
                now,
                now,
            ),
        )
        cur.execute(
            """
            INSERT INTO source_listings (
              id, source_id, canonical_id, external_requisition_id,
              original_url, apply_url, content_hash,
              first_seen_at, last_seen_at, last_verified_at, status
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'active')
            """,
            (
                listing_id,
                source_id,
                canonical_id,
                vacancy.external_requisition_id,
                vacancy.original_url,
                vacancy.apply_url,
                content_hash,
                now,
                now,
                now,
            ),
        )
    return listing_id, True, False


def close_listing(conn, listing_id: str, canonical_id: str, reason: str) -> None:
    now = _utcnow()
    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE source_listings SET status = 'closed', updated_at = %s WHERE id = %s
            """,
            (now, listing_id),
        )
        cur.execute(
            """
            UPDATE canonical_vacancies
            SET status = 'closed', closed_at = %s, closed_reason = %s, updated_at = %s
            WHERE id = %s
            """,
            (now, reason, now, canonical_id),
        )


def crawl_fixture_source(
    conn,
    source: dict[str, Any],
    settings: Settings,
    http: SyncCrawlHttpClient,
) -> dict[str, int]:
    source_id = str(source["id"])
    slug = source["slug"]
    stats = {
        "pages_fetched": 0,
        "jobs_seen": 0,
        "jobs_created": 0,
        "jobs_updated": 0,
        "jobs_closed": 0,
    }

    if source.get("paused") or not source.get("enabled"):
        logger.info("Source %s skipped (disabled or paused)", slug)
        return stats

    base = settings.fixture_source_base
    if slug != "local-fixture":
        base = f"https://{source['domain']}"

    feed_url = urljoin(base + "/", "feed.json")
    robots_url = urljoin(base + "/", "robots.txt")

    opt_outs = fetch_all(conn, "SELECT domain, url_pattern FROM opt_outs")
    for row in opt_outs:
        if url_matches_opt_out(feed_url, row.get("domain"), row.get("url_pattern")):
            logger.warning("Opt-out blocks feed for source %s", slug)
            return stats

    run_id = str(uuid.uuid4())
    now = _utcnow()
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO crawl_runs (id, source_id, status, worker_id, heartbeat_at)
            VALUES (%s, %s, 'running', %s, %s)
            """,
            (run_id, source_id, settings.worker_id, now),
        )
    conn.commit()

    def heartbeat() -> None:
        execute(
            conn,
            "UPDATE crawl_runs SET heartbeat_at = %s WHERE id = %s",
            (_utcnow(), run_id),
        )
        conn.commit()

    try:
        r_resp = http.fetch(robots_url)
        stats["pages_fetched"] += 1
        rules = robots._parse_robots(r_resp.text, settings.crawler_user_agent)
        if not robots.is_allowed(rules, "/feed.json"):
            raise RuntimeError("robots.txt disallows feed")

        all_vacancies: list[extract.NormalizedVacancy] = []
        page = 1
        is_complete_snapshot = True
        while True:
            page_url = f"{feed_url}?page={page}" if page > 1 else feed_url
            if not robots.is_allowed(rules, robots.path_for_url(page_url)):
                break
            resp = http.fetch(page_url)
            stats["pages_fetched"] += 1
            heartbeat()
            if resp.status_code != 200:
                raise RuntimeError(f"Feed HTTP {resp.status_code}")
            payload = resp.json()
            batch, page_complete = extract.parse_fixture_feed(payload, source_base=base)
            all_vacancies.extend(batch)
            if payload.get("has_more"):
                is_complete_snapshot = False
                page += 1
                continue
            is_complete_snapshot = page_complete and not payload.get("has_more", False)
            break

        seen_urls: set[str] = set()
        approved_hosts = source.get("approved_apply_hosts") or []
        if isinstance(approved_hosts, str):
            approved_hosts = json.loads(approved_hosts)

        for vacancy in all_vacancies:
            stats["jobs_seen"] += 1
            if vacancy.source_status == "closed":
                ex = find_listing(conn, source_id, vacancy)
                if ex:
                    close_listing(conn, str(ex["id"]), str(ex["canonical_id"]), "closed_in_feed")
                    stats["jobs_closed"] += 1
                continue

            if any(
                url_matches_opt_out(vacancy.original_url, row.get("domain"), row.get("url_pattern"))
                for row in opt_outs
            ):
                logger.info("Skipping opted-out URL %s", vacancy.original_url)
                continue

            if not mirror_host_allowed(vacancy.original_url, list(approved_hosts)):
                logger.info("URL host not approved: %s", vacancy.original_url)
                continue

            content_hash = extract.content_fingerprint(vacancy)
            seen_urls.add(vacancy.original_url)

            detail_resp = http.fetch(vacancy.original_url)
            stats["pages_fetched"] += 1
            if extract.html_indicates_closed(detail_resp.text):
                ex = find_listing(conn, source_id, vacancy)
                if ex:
                    close_listing(conn, str(ex["id"]), str(ex["canonical_id"]), "filled_html")
                    stats["jobs_closed"] += 1
                continue
            if extract.redirect_indicates_closure(
                detail_resp.status_code, detail_resp.headers.get("location")
            ):
                ex = find_listing(conn, source_id, vacancy)
                if ex:
                    close_listing(conn, str(ex["id"]), str(ex["canonical_id"]), "redirect_careers")
                    stats["jobs_closed"] += 1
                continue

            with transaction(conn):
                _lid, created, updated = upsert_vacancy(conn, source_id, vacancy, content_hash)
                if created:
                    stats["jobs_created"] += 1
                elif updated:
                    stats["jobs_updated"] += 1

        active_listings = fetch_all(
            conn,
            """
            SELECT sl.id, sl.canonical_id, sl.original_url
            FROM source_listings sl
            WHERE sl.source_id = %s AND sl.status = 'active'
            """,
            (source_id,),
        )

        missing = [row for row in active_listings if row["original_url"] not in seen_urls]
        if missing and is_complete_snapshot:
            if extract.should_mass_drop_quarantine(len(active_listings), len(missing)):
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        UPDATE crawl_runs SET quarantine_reason = %s WHERE id = %s
                        """,
                        (
                            f"mass_drop: {len(missing)}/{len(active_listings)} missing",
                            run_id,
                        ),
                    )
                for row in missing:
                    with conn.cursor() as cur:
                        cur.execute(
                            "UPDATE source_listings SET status = 'quarantined', updated_at = %s WHERE id = %s",
                            (_utcnow(), str(row["id"])),
                        )
                        cur.execute(
                            "UPDATE canonical_vacancies SET status = 'quarantined', updated_at = %s WHERE id = %s",
                            (_utcnow(), str(row["canonical_id"])),
                        )
            else:
                for row in missing:
                    close_listing(
                        conn,
                        str(row["id"]),
                        str(row["canonical_id"]),
                        "missing_from_snapshot",
                    )
                    stats["jobs_closed"] += 1

        freshness = int(source.get("freshness_hours") or settings.default_freshness_hours)
        cutoff = _utcnow() - timedelta(hours=freshness)
        stale = fetch_all(
            conn,
            """
            SELECT sl.id, sl.canonical_id
            FROM source_listings sl
            JOIN canonical_vacancies cv ON cv.id = sl.canonical_id
            WHERE sl.source_id = %s
              AND sl.status = 'active'
              AND (sl.last_verified_at IS NULL OR sl.last_verified_at < %s)
            """,
            (source_id, cutoff),
        )
        for row in stale:
            with conn.cursor() as cur:
                cur.execute(
                    "UPDATE canonical_vacancies SET status = 'stale', updated_at = %s WHERE id = %s",
                    (_utcnow(), str(row["canonical_id"])),
                )

        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE crawl_runs SET
                  finished_at = %s,
                  status = 'ok',
                  pages_fetched = %s,
                  jobs_seen = %s,
                  jobs_created = %s,
                  jobs_updated = %s,
                  jobs_closed = %s,
                  is_complete_snapshot = %s,
                  heartbeat_at = %s
                WHERE id = %s
                """,
                (
                    _utcnow(),
                    stats["pages_fetched"],
                    stats["jobs_seen"],
                    stats["jobs_created"],
                    stats["jobs_updated"],
                    stats["jobs_closed"],
                    is_complete_snapshot,
                    _utcnow(),
                    run_id,
                ),
            )
        conn.commit()
    except Exception as exc:
        logger.exception("Crawl failed for %s", slug)
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE crawl_runs SET status = 'error', error_summary = %s, finished_at = %s
                WHERE id = %s
                """,
                (str(exc)[:2000], _utcnow(), run_id),
            )
        conn.commit()
        raise

    return stats


def run_enabled_sources(settings: Settings) -> list[dict[str, int]]:
    http = SyncCrawlHttpClient(
        user_agent=settings.crawler_user_agent,
        timeout_seconds=settings.worker_request_timeout_seconds,
        allow_local_sources=settings.allow_local_sources,
        per_host_concurrency=settings.worker_concurrency_per_host,
    )
    results: list[dict[str, int]] = []
    try:
        with connection() as conn:
            sources = fetch_all(
                conn,
                """
                SELECT * FROM sources
                WHERE enabled = true AND paused = false
                ORDER BY slug
                """,
            )
            for source in sources:
                stats = crawl_fixture_source(conn, source, settings, http)
                results.append({"slug": source["slug"], **stats})
    finally:
        http.close()
    return results


def seed_perf_fixture_listings(conn, count: int, source_id: str, base: str) -> int:
    """Insert synthetic listings for performance smoke tests."""
    created = 0
    for i in range(count):
        vac = extract.NormalizedVacancy(
            external_id=f"perf-{i}",
            external_requisition_id=f"PERF-{i}",
            original_url=f"{base}/jobs/perf-{i}",
            apply_url=f"{base}/jobs/perf-{i}/apply",
            employer_name="Perf Corp",
            title=f"Engineer {i}",
            country_code="US",
            city="Austin",
        )
        content_hash = extract.content_fingerprint(vac)
        with transaction(conn):
            _, c, _ = upsert_vacancy(conn, source_id, vac, content_hash)
            if c:
                created += 1
    return created