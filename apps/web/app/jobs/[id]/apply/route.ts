import { NextRequest, NextResponse } from "next/server";
import { resolveApplyRedirect } from "@/lib/jobs";
import { recordMetric } from "@/lib/metrics";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const result = await resolveApplyRedirect(id);

  if (result.kind === "not_found") {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (result.kind === "closed") {
    const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Apply unavailable · FairList</title></head>
<body style="font-family:system-ui,sans-serif;background:#0d2229;color:#e8f4f2;padding:2rem">
<h1>Applications closed at source</h1>
<p>This vacancy is no longer accepting applications through the original listing.</p>
<p><a href="/jobs/${id}" style="color:#2dd4bf">View vacancy details</a> · <a href="/search" style="color:#2dd4bf">Search jobs</a></p>
</body></html>`;
    return new NextResponse(html, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  if (result.kind === "invalid") {
    return NextResponse.json({ error: "invalid_apply_url" }, { status: 400 });
  }

  await recordMetric("outbound_apply", { vacancy_id: id }).catch(() => {});

  return NextResponse.redirect(result.url, 302);
}