import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { hashForPrivacy } from "@/lib/metrics";

const bodySchema = z.object({
  jobId: z.string().uuid(),
  reason: z.string().min(1).max(120),
  details: z.string().max(2000).optional(),
});

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const forwarded = req.headers.get("x-forwarded-for");
  const ipHash = hashForPrivacy(forwarded ?? "anon");

  await query(
    `INSERT INTO job_reports (vacancy_id, reason, details, ip_hash) VALUES ($1::uuid, $2, $3, $4)`,
    [parsed.data.jobId, parsed.data.reason, parsed.data.details ?? null, ipHash],
  );

  return NextResponse.json({ ok: true });
}