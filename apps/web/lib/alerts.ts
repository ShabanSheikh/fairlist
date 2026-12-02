import { randomBytes } from "node:crypto";
import { query, queryOne } from "@/lib/db";
import type { SearchParams } from "@/lib/search";

function token(): string {
  return randomBytes(24).toString("hex");
}

export function fingerprintQuery(queryJson: SearchParams): string {
  return JSON.stringify(queryJson, Object.keys(queryJson).sort());
}

export async function createAlertSubscription(
  email: string,
  queryJson: SearchParams,
): Promise<{ verifyToken: string }> {
  const verifyToken = token();
  const unsubToken = token();
  const fp = fingerprintQuery(queryJson);
  await query(
    `
    INSERT INTO alert_subscriptions (email, verify_token, unsub_token, query_json, query_fingerprint)
    VALUES ($1, $2, $3, $4::jsonb, $5)
  ON CONFLICT (email, query_fingerprint) DO UPDATE SET verify_token = EXCLUDED.verify_token
  `,
    [email.toLowerCase(), verifyToken, unsubToken, JSON.stringify(queryJson), fp],
  );
  return { verifyToken };
}

export async function verifyAlert(tokenValue: string): Promise<boolean> {
  const row = await queryOne<{ id: string }>(
    `SELECT id FROM alert_subscriptions WHERE verify_token = $1 AND email_verified = false`,
    [tokenValue],
  );
  if (!row) return false;
  await query(
    `UPDATE alert_subscriptions SET email_verified = true WHERE id = $1`,
    [row.id],
  );
  return true;
}

export async function unsubscribeAlert(tokenValue: string): Promise<boolean> {
  const result = await query(
    `DELETE FROM alert_subscriptions WHERE unsub_token = $1 RETURNING id`,
    [tokenValue],
  );
  return result.length > 0;
}