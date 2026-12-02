from __future__ import annotations

import json
from pathlib import Path

from fairlist_worker import extract

FIXTURE_ROOT = Path("/home/sheikh/fairlist/fixtures/source/jobs")


def test_parse_multilingual_title_and_currency():
    raw = json.loads((FIXTURE_ROOT / "eng-montreal-001.json").read_text(encoding="utf-8"))
    v = extract.parse_fixture_job(raw, source_base="http://127.0.0.1:8099")
    assert v.title == "Ingénieure logiciel senior"
    assert v.title_language == "fr"
    assert v.salary_currency == "CAD"
    assert v.required_skills == ["Python", "PostgreSQL"]
    assert v.preferred_skills == ["Kafka"]


def test_ternary_fields_preserved():
    raw = json.loads((FIXTURE_ROOT / "worldwide-004.json").read_text(encoding="utf-8"))
    v = extract.parse_fixture_job(raw, source_base="http://127.0.0.1:8099")
    assert v.worldwide_eligibility == "yes"
    assert v.visa_sponsorship == "unspecified"
    fields = v.to_canonical_fields()
    assert fields["worldwide_eligibility"] == "yes"
    assert fields["visa_sponsorship"] == "unspecified"


def test_same_title_different_location_not_merged_by_fingerprint():
    a = extract.parse_fixture_job(
        json.loads((FIXTURE_ROOT / "same-title-a.json").read_text(encoding="utf-8")),
        source_base="http://127.0.0.1:8099",
    )
    b = extract.parse_fixture_job(
        json.loads((FIXTURE_ROOT / "same-title-b.json").read_text(encoding="utf-8")),
        source_base="http://127.0.0.1:8099",
    )
    assert a.title == b.title
    assert extract.content_fingerprint(a) != extract.content_fingerprint(b)


def test_no_visa_inference_from_title_only():
    raw = {
        "id": "bare-001",
        "title": "Visa Sponsorship Engineer Worldwide",
        "employer": "Acme",
        "status": "active",
    }
    v = extract.parse_fixture_job(raw, source_base="http://127.0.0.1:8099")
    assert v.visa_sponsorship == "unspecified"
    assert v.worldwide_eligibility == "unspecified"
    assert v.experience_years_min is None