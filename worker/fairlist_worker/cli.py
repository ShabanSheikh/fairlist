from __future__ import annotations

import argparse
import logging
import sys
import time

from fairlist_worker import ingest
from fairlist_worker.alerts import run_alerts
from fairlist_worker.config import load_settings
from fairlist_worker.db import connection, fetch_one, init_db

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("fairlist_worker")


def cmd_once(_: argparse.Namespace) -> int:
    settings = load_settings()
    init_db(settings.database_url)
    results = ingest.run_enabled_sources(settings)
    for r in results:
        logger.info("Crawled %s: %s", r.get("slug"), r)
    return 0


def cmd_run(args: argparse.Namespace) -> int:
    settings = load_settings()
    init_db(settings.database_url)
    interval = args.interval or settings.crawl_loop_interval_seconds
    logger.info("Worker loop every %.1fs", interval)
    while True:
        try:
            ingest.run_enabled_sources(settings)
            run_alerts(settings)
        except Exception:
            logger.exception("Loop iteration failed")
        time.sleep(interval)


def cmd_alerts(_: argparse.Namespace) -> int:
    settings = load_settings()
    init_db(settings.database_url)
    n = run_alerts(settings)
    logger.info("Sent %d alert(s)", n)
    return 0


def cmd_seed_perf(args: argparse.Namespace) -> int:
    settings = load_settings()
    init_db(settings.database_url)
    count = args.count
    with connection() as conn:
        row = fetch_one(conn, "SELECT id FROM sources WHERE slug = 'local-fixture'")
        if not row:
            logger.error("local-fixture source not found")
            return 1
        created = ingest.seed_perf_fixture_listings(
            conn,
            count,
            str(row["id"]),
            settings.fixture_source_base,
        )
        conn.commit()
    logger.info("seed-perf created %d listings", created)
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="fairlist_worker", description="FairList ingestion worker")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("once", help="Single crawl of enabled sources")
    run_p = sub.add_parser("run", help="Crawl loop with alerts")
    run_p.add_argument("--interval", type=float, default=None, help="Seconds between crawls")

    sub.add_parser("alerts", help="Send pending job alerts")

    seed = sub.add_parser("seed-perf", help="Insert synthetic listings for perf smoke tests")
    seed.add_argument("--count", type=int, default=100)
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    if args.command == "once":
        return cmd_once(args)
    if args.command == "run":
        return cmd_run(args)
    if args.command == "alerts":
        return cmd_alerts(args)
    if args.command == "seed-perf":
        return cmd_seed_perf(args)
    parser.print_help()
    return 1


if __name__ == "__main__":
    sys.exit(main())