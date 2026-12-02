import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recordMetric, type MetricEventType } from "@/lib/metrics";

const bodySchema = z.object({
  event: z.enum([
    "search_with_results",
    "zero_results",
    "return_visit",
    "outbound_apply",
  ]),
  props: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .optional(),
});

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  await recordMetric(parsed.data.event as MetricEventType, parsed.data.props ?? {});
  return NextResponse.json({ ok: true });
}