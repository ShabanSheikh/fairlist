from __future__ import annotations

import json
import logging
import smtplib
from email.message import EmailMessage
from typing import Any

from fairlist_worker.config import Settings
from fairlist_worker.db import connection, execute, fetch_all, fetch_one

logger = logging.getLogger(__name__)


def vacancy_matches_query(vacancy: dict[str, Any], query: dict[str, Any]) -> bool:
    """Simple JSON query matcher for alert subscriptions."""
    if not query:
        return True
    for key, expected in query.items():
        if key == "text":
            needle = str(expected).lower()
            hay = f"{vacancy.get('title','')} {vacancy.get('employer_name','')}".lower()
            if needle not in hay:
                return False
            continue
        actual = vacancy.get(key)
        if isinstance(expected, list):
            if actual not in expected and str(actual) not in [str(x) for x in expected]:
                return False
        elif str(actual) != str(expected):
            return False
    return True


def send_smtp(settings: Settings, to_email: str, subject: str, body: str) -> None:
    msg = EmailMessage()
    msg["From"] = settings.smtp_from
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.set_content(body)
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=30) as smtp:
        smtp.send_message(msg)


def run_alerts(settings: Settings) -> int:
    sent = 0
    with connection() as conn:
        subs = fetch_all(
            conn,
            """
            SELECT id, email, query_json, unsub_token
            FROM alert_subscriptions
            WHERE email_verified = true
            """,
        )
        vacancies = fetch_all(
            conn,
            """
            SELECT cv.*, sl.apply_url
            FROM canonical_vacancies cv
            JOIN source_listings sl ON sl.canonical_id = cv.id AND sl.is_primary = true
            WHERE cv.status = 'active'
            ORDER BY cv.first_seen_at DESC
            LIMIT 500
            """,
        )
        for sub in subs:
            q = sub["query_json"]
            if isinstance(q, str):
                q = json.loads(q)
            for vac in vacancies:
                if not vacancy_matches_query(vac, q or {}):
                    continue
                existing = fetch_one(
                    conn,
                    """
                    SELECT id FROM alert_deliveries
                    WHERE subscription_id = %s AND vacancy_id = %s
                    """,
                    (str(sub["id"]), str(vac["id"])),
                )
                if existing:
                    continue
                unsub = sub["unsub_token"]
                body = (
                    f"New job: {vac['title']} at {vac['employer_name']}\n"
                    f"Apply: {vac.get('apply_url','')}\n\n"
                    f"Unsubscribe token: {unsub}\n"
                )
                try:
                    send_smtp(
                        settings,
                        sub["email"],
                        f"FairList alert: {vac['title']}",
                        body,
                    )
                    execute(
                        conn,
                        """
                        INSERT INTO alert_deliveries (subscription_id, vacancy_id)
                        VALUES (%s, %s)
                        ON CONFLICT (subscription_id, vacancy_id) DO NOTHING
                        """,
                        (str(sub["id"]), str(vac["id"])),
                    )
                    execute(
                        conn,
                        "UPDATE alert_subscriptions SET last_sent_at = now() WHERE id = %s",
                        (str(sub["id"]),),
                    )
                    conn.commit()
                    sent += 1
                except Exception:
                    logger.exception("Failed to send alert to %s", sub["email"])
                    conn.rollback()
    return sent