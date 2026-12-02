import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAlertSubscription } from "@/lib/alerts";
import { sendAlertVerificationEmail } from "@/lib/mail";
import { searchParamsSchema } from "@/lib/search";

const bodySchema = z.object({
  email: z.string().email(),
  query: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const queryParsed = searchParamsSchema.safeParse(parsed.data.query ?? {});
  if (!queryParsed.success) {
    return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  }

  try {
    const { verifyToken } = await createAlertSubscription(
      parsed.data.email,
      queryParsed.data,
    );
    await sendAlertVerificationEmail(parsed.data.email, verifyToken);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}