from __future__ import annotations

import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


def _env_bool(key: str, default: bool = False) -> bool:
    raw = os.environ.get(key)
    if raw is None:
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


@dataclass(frozen=True)
class Settings:
    database_url: str
    fixture_source_base: str
    crawler_user_agent: str
    allow_local_sources: bool
    default_freshness_hours: int
    worker_concurrency_per_host: int
    worker_request_timeout_seconds: float
    smtp_host: str
    smtp_port: int
    smtp_from: str
    worker_id: str
    crawl_loop_interval_seconds: float

    @classmethod
    def from_env(cls) -> Settings:
        database_url = os.environ.get("DATABASE_URL", "")
        if not database_url:
            raise ValueError("DATABASE_URL is required")
        return cls(
            database_url=database_url,
            fixture_source_base=os.environ.get("FIXTURE_SOURCE_BASE", "http://127.0.0.1:8099").rstrip(
                "/"
            ),
            crawler_user_agent=os.environ.get(
                "CRAWLER_USER_AGENT", "FairListBot/1.0 (+https://fairlist.example/bot)"
            ),
            allow_local_sources=_env_bool("ALLOW_LOCAL_SOURCES", False),
            default_freshness_hours=int(os.environ.get("DEFAULT_FRESHNESS_HOURS", "72")),
            worker_concurrency_per_host=int(os.environ.get("WORKER_CONCURRENCY_PER_HOST", "1")),
            worker_request_timeout_seconds=float(
                os.environ.get("WORKER_REQUEST_TIMEOUT_SECONDS", "15")
            ),
            smtp_host=os.environ.get("SMTP_HOST", "127.0.0.1"),
            smtp_port=int(os.environ.get("SMTP_PORT", "1025")),
            smtp_from=os.environ.get("SMTP_FROM", "alerts@fairlist.local"),
            worker_id=os.environ.get("WORKER_ID", "worker-1"),
            crawl_loop_interval_seconds=float(os.environ.get("CRAWL_LOOP_INTERVAL_SECONDS", "60")),
        )


def load_settings() -> Settings:
    return Settings.from_env()