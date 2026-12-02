#!/usr/bin/env python3
"""Deterministic local vacancy source for FairList acceptance tests.

Serves a JSON feed and HTML job pages from ./jobs. Content can change during
a test by rewriting files under /app/jobs (bind-mounted in Compose).
"""
from __future__ import annotations

import json
import os
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
JOBS = ROOT / "jobs"
STATIC = ROOT / "static"
PORT = int(os.environ.get("FIXTURE_PORT", "8099"))


def load_jobs() -> list[dict]:
    jobs: list[dict] = []
    if not JOBS.exists():
        return jobs
    for path in sorted(JOBS.glob("*.json")):
        if path.name.startswith("_"):
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        data["_file"] = path.name
        jobs.append(data)
    return jobs


class Handler(BaseHTTPRequestHandler):
    server_version = "FairListFixture/1.0"

    def log_message(self, fmt: str, *args) -> None:  # noqa: A003
        print(f"[fixture] {self.address_string()} - {fmt % args}")

    def _send(self, code: int, body: bytes, content_type: str) -> None:
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"

        # Simulated rate limit / timeout hooks for recovery tests
        if path == "/__control/429":
            self.send_response(429)
            self.send_header("Retry-After", "1")
            self.end_headers()
            return
        if path == "/__control/timeout":
            time.sleep(float(os.environ.get("FIXTURE_TIMEOUT_SLEEP", "30")))
            self._send(200, b"ok", "text/plain")
            return

        if path == "/robots.txt":
            body = (STATIC / "robots.txt").read_bytes() if (STATIC / "robots.txt").exists() else (
                b"User-agent: *\nAllow: /\n"
            )
            self._send(200, body, "text/plain; charset=utf-8")
            return

        if path in ("/feed.json", "/feed"):
            jobs = [j for j in load_jobs() if j.get("status", "active") == "active"]
            # Pagination support for partial-feed tests
            page = int(dict(x.split("=") for x in (parsed.query.split("&") if parsed.query else []) if "=" in x).get("page", "1"))
            page_size = int(os.environ.get("FIXTURE_PAGE_SIZE", "50"))
            start = (page - 1) * page_size
            chunk = jobs[start : start + page_size]
            payload = {
                "page": page,
                "page_size": page_size,
                "total": len(jobs),
                "has_more": start + page_size < len(jobs),
                "jobs": [{k: v for k, v in j.items() if not k.startswith("_")} for j in chunk],
            }
            self._send(200, json.dumps(payload, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8")
            return

        if path.endswith("/apply") and path.startswith("/jobs/"):
            slug = path[len("/jobs/") : -len("/apply")].strip("/")
            job_path = JOBS / f"{slug}.json"
            if not job_path.exists():
                self._send(404, b"Not found", "text/plain")
                return
            job = json.loads(job_path.read_text(encoding="utf-8"))
            html = f"""<!doctype html><html><head><title>Apply — {job.get('title')}</title></head>
<body><h1>Application form for {job.get('title')}</h1>
<p id="vacancy-id">{job.get('id')}</p></body></html>"""
            self._send(200, html.encode("utf-8"), "text/html; charset=utf-8")
            return

        if path.startswith("/jobs/"):
            slug = path.split("/jobs/", 1)[1]
            job_path = JOBS / f"{slug}.json"
            if not job_path.exists():
                self._send(404, b"Not found", "text/plain")
                return
            job = json.loads(job_path.read_text(encoding="utf-8"))
            if job.get("status") == "closed":
                html = f"""<!doctype html><html lang="en"><head><title>Filled — {job.get('title','')}</title></head>
<body><h1>This position has been filled</h1><p>Thank you for your interest.</p></body></html>"""
                self._send(200, html.encode("utf-8"), "text/html; charset=utf-8")
                return
            if job.get("redirect_to_careers"):
                self.send_response(302)
                self.send_header("Location", "/careers")
                self.end_headers()
                return
            salary = "Salary undisclosed"
            if job.get("salary_disclosed"):
                salary = f"{job.get('salary_currency','')} {job.get('salary_min','')}–{job.get('salary_max','')} / {job.get('salary_period','')}"
            html = f"""<!doctype html><html lang="{job.get('ad_language','en')}"><head>
<meta charset="utf-8"/><title>{job.get('title')} — {job.get('employer')}</title>
<script type="application/ld+json">{json.dumps({
  "@context": "https://schema.org",
  "@type": "JobPosting",
  "title": job.get("title"),
  "hiringOrganization": {"@type": "Organization", "name": job.get("employer")},
  "datePosted": job.get("employer_published_at"),
  "description": job.get("description_summary"),
  "url": f"http://127.0.0.1:{PORT}/jobs/{slug}",
}, ensure_ascii=False)}</script>
</head><body>
<header><p>Fixture Source</p></header>
<main>
  <h1>{job.get('title')}</h1>
  <p data-employer>{job.get('employer')}</p>
  <p data-location>{job.get('city') or ''}, {job.get('country_code') or ''}</p>
  <p data-salary>{salary}</p>
  <article>{job.get('description_summary','')}</article>
  <a id="apply" href="/jobs/{slug}/apply">Apply on this page</a>
</main>
</body></html>"""
            self._send(200, html.encode("utf-8"), "text/html; charset=utf-8")
            return

        if path == "/careers":
            self._send(200, b"<html><body><h1>Careers home</h1></body></html>", "text/html; charset=utf-8")
            return

        if path == "/health":
            self._send(200, b'{"ok":true}', "application/json")
            return

        self._send(404, b"Not found", "text/plain")


def main() -> None:
    JOBS.mkdir(parents=True, exist_ok=True)
    STATIC.mkdir(parents=True, exist_ok=True)
    httpd = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    print(f"Fixture source listening on :{PORT}")
    httpd.serve_forever()


if __name__ == "__main__":
    main()
