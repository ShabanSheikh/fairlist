import { createHash } from "node:crypto";
import { query } from "@/lib/db";

const ALLOWED_EVENTS = new Set([
  "search_with_results",
  "zero_results",
  "return_visit",
  "outbound_apply",
]);

export type MetricEventType =
  | "search_with_results"
  | "zero_results"
  | "return_visit"
  | "outbound_apply";

export type MetricProps = Record<
  string,
  string | number | boolean | null | undefined
>;

export function sanitizeMetricProps(props: MetricProps): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined) continue;
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      if (key.toLowerCase().includes("email") || key.toLowerCase().includes("ip")) {
        continue;
      }
      out[key] = value;
    }
  }
  return out;
}

export async function recordMetric(
  eventType: MetricEventType,
  props: MetricProps = {},
): Promise<void> {
  if (!ALLOWED_EVENTS.has(eventType)) {
    return;
  }
  const clean = sanitizeMetricProps(props);
  await query(
    `INSERT INTO metrics_events (event_type, props) VALUES ($1, $2::jsonb)`,
    [eventType, JSON.stringify(clean)],
  );
}

export function hashForPrivacy(input: string): string {
  return createHash("sha256").update(input).digest("hex").slice(0, 32);
}