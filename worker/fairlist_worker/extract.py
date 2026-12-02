from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime
from typing import Any
from urllib.parse import urljoin, urlparse

from pydantic import BaseModel, Field

TERNARY_FIELDS = frozenset({"worldwide_eligibility", "relocation", "visa_sponsorship"})
WORKPLACE_VALUES = frozenset({"remote", "hybrid", "onsite", "unspecified"})


class NormalizedVacancy(BaseModel):
    external_id: str
    external_requisition_id: str | None = None
    original_url: str
    apply_url: str
    employer_name: str
    title: str
    title_language: str = "und"
    description_summary: str | None = None
    workplace: str = "unspecified"
    residence_eligibility: list[str] = Field(default_factory=list)
    worldwide_eligibility: str = "unspecified"
    relocation: str = "unspecified"
    visa_sponsorship: str = "unspecified"
    profession: str | None = None
    category: str | None = None
    country_code: str | None = None
    region: str | None = None
    city: str | None = None
    required_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)
    experience_years_min: int | None = None
    experience_years_max: int | None = None
    seniority: str = "unspecified"
    ad_language: str | None = None
    working_language: str | None = None
    employment_type: str | None = None
    salary_min: float | None = None
    salary_max: float | None = None
    salary_currency: str | None = None
    salary_period: str | None = None
    salary_disclosed: bool = False
    employer_published_at: datetime | None = None
    application_deadline: datetime | None = None
    source_status: str = "active"
    employer_requisition_key: str | None = None

    def location_key(self) -> str:
        parts = [
            self.country_code or "",
            self.region or "",
            self.city or "",
        ]
        return "|".join(parts)

    def to_canonical_fields(self) -> dict[str, Any]:
        return {
            "employer_name": self.employer_name,
            "title": self.title,
            "title_language": self.title_language,
            "description_summary": self.description_summary,
            "workplace": self.workplace if self.workplace in WORKPLACE_VALUES else "unspecified",
            "residence_eligibility": self.residence_eligibility,
            "worldwide_eligibility": self._ternary(self.worldwide_eligibility),
            "relocation": self._ternary(self.relocation),
            "visa_sponsorship": self._ternary(self.visa_sponsorship),
            "profession": self.profession,
            "category": self.category,
            "country_code": self.country_code,
            "region": self.region,
            "city": self.city,
            "required_skills": self.required_skills,
            "preferred_skills": self.preferred_skills,
            "experience_years_min": self.experience_years_min,
            "experience_years_max": self.experience_years_max,
            "seniority": self.seniority or "unspecified",
            "ad_language": self.ad_language,
            "working_language": self.working_language,
            "employment_type": self.employment_type,
            "salary_min": self.salary_min,
            "salary_max": self.salary_max,
            "salary_currency": self.salary_currency,
            "salary_period": self.salary_period,
            "salary_disclosed": self.salary_disclosed,
            "employer_published_at": self.employer_published_at,
            "application_deadline": self.application_deadline,
            "employer_requisition_key": self.employer_requisition_key,
        }

    @staticmethod
    def _ternary(value: str) -> str:
        v = (value or "unspecified").lower()
        if v in ("yes", "no", "unspecified"):
            return v
        return "unspecified"


def _parse_dt(value: Any) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value
    text = str(value).strip()
    if not text:
        return None
    try:
        return datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return None


def _ternary_from_feed(raw: Any) -> str:
    if raw is None:
        return "unspecified"
    if isinstance(raw, bool):
        return "yes" if raw else "no"
    s = str(raw).strip().lower()
    if s in ("yes", "no", "unspecified"):
        return s
    return "unspecified"


def _skills_list(value: Any) -> list[str]:
    if not value:
        return []
    if isinstance(value, list):
        return [str(x).strip() for x in value if str(x).strip()]
    return []


def parse_fixture_job(
    raw: dict[str, Any],
    *,
    source_base: str,
) -> NormalizedVacancy:
    """Parse one fixture feed job; never infer ternary/experience from title alone."""
    job_id = str(raw.get("id") or raw.get("slug") or "").strip()
    if not job_id:
        raise ValueError("Job missing id")

    base = source_base.rstrip("/")
    original_url = f"{base}/jobs/{job_id}"
    apply_path = raw.get("apply_path") or f"/jobs/{job_id}/apply"
    if apply_path.startswith("http"):
        apply_url = apply_path
    else:
        apply_url = urljoin(f"{base}/", apply_path.lstrip("/"))

    ext_req = raw.get("external_requisition_id")
    ext_req_str = str(ext_req).strip() if ext_req is not None else None

    return NormalizedVacancy(
        external_id=job_id,
        external_requisition_id=ext_req_str,
        original_url=original_url,
        apply_url=apply_url,
        employer_name=str(raw.get("employer") or raw.get("employer_name") or "Unknown"),
        title=str(raw.get("title") or "Untitled"),
        title_language=str(raw.get("title_language") or "und"),
        description_summary=raw.get("description_summary"),
        workplace=str(raw.get("workplace") or "unspecified"),
        residence_eligibility=[str(c).upper() for c in (raw.get("residence_eligibility") or [])],
        worldwide_eligibility=_ternary_from_feed(raw.get("worldwide_eligibility")),
        relocation=_ternary_from_feed(raw.get("relocation")),
        visa_sponsorship=_ternary_from_feed(raw.get("visa_sponsorship")),
        profession=raw.get("profession"),
        category=raw.get("category"),
        country_code=raw.get("country_code"),
        region=raw.get("region"),
        city=raw.get("city"),
        required_skills=_skills_list(raw.get("required_skills")),
        preferred_skills=_skills_list(raw.get("preferred_skills")),
        experience_years_min=raw.get("experience_years_min"),
        experience_years_max=raw.get("experience_years_max"),
        seniority=str(raw.get("seniority") or "unspecified"),
        ad_language=raw.get("ad_language"),
        working_language=raw.get("working_language"),
        employment_type=raw.get("employment_type"),
        salary_min=raw.get("salary_min"),
        salary_max=raw.get("salary_max"),
        salary_currency=raw.get("salary_currency"),
        salary_period=raw.get("salary_period"),
        salary_disclosed=bool(raw.get("salary_disclosed", False)),
        employer_published_at=_parse_dt(raw.get("employer_published_at")),
        application_deadline=_parse_dt(raw.get("application_deadline")),
        source_status=str(raw.get("status") or "active").lower(),
        employer_requisition_key=ext_req_str,
    )


def parse_fixture_feed(
    payload: dict[str, Any],
    *,
    source_base: str,
) -> tuple[list[NormalizedVacancy], bool]:
    """Return vacancies and whether feed represents a complete snapshot."""
    jobs = payload.get("jobs") or []
    vacancies = [parse_fixture_job(j, source_base=source_base) for j in jobs]
    has_more = bool(payload.get("has_more", False))
    is_complete = not has_more and payload.get("page", 1) >= 1
    return vacancies, is_complete


def content_fingerprint(vacancy: NormalizedVacancy) -> str:
    payload = {
        "employer": vacancy.employer_name,
        "title": vacancy.title,
        "location": vacancy.location_key(),
        "description": (vacancy.description_summary or "")[:2000],
        "req": vacancy.external_requisition_id,
    }
    blob = json.dumps(payload, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(blob.encode("utf-8")).hexdigest()


def host_from_url(url: str) -> str:
    return (urlparse(url).hostname or "").lower()


def listing_match_key(
    source_id: str,
    original_url: str,
    external_requisition_id: str | None,
    location_key: str,
) -> tuple[str, ...]:
    return (source_id, original_url)


def listing_match_key_alt(
    source_id: str,
    external_requisition_id: str | None,
    location_key: str,
) -> tuple[str, ...] | None:
    if not external_requisition_id:
        return None
    return (source_id, external_requisition_id, location_key)


def should_mass_drop_quarantine(
    previously_active: int,
    missing_from_snapshot: int,
    *,
    threshold: float = 0.5,
) -> bool:
    if previously_active <= 0:
        return False
    ratio = missing_from_snapshot / previously_active
    return ratio > threshold


FILLED_HTML_PATTERN = re.compile(
    r"position has been filled|This position has been filled",
    re.IGNORECASE,
)


def html_indicates_closed(html: str) -> bool:
    return bool(FILLED_HTML_PATTERN.search(html))


def redirect_indicates_closure(status_code: int, location: str | None) -> bool:
    if status_code not in (301, 302, 303, 307, 308):
        return False
    if not location:
        return False
    path = urlparse(location).path.rstrip("/").lower()
    return path == "/careers" or path.endswith("/careers")