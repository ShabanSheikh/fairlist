import Link from "next/link";
import { notFound } from "next/navigation";
import { BookmarkButton } from "@/components/BookmarkButton";
import { ReportJobButton } from "@/components/ReportJobButton";
import { AdSlot } from "@/components/AdSlot";
import { getJobById, jobPostingJsonLd } from "@/lib/jobs";
import { appBaseUrl } from "@/lib/utils";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function JobDetailPage({ params }: Props) {
  const { id } = await params;
  const job = await getJobById(id);
  if (!job) notFound();

  const closed = job.status !== "active";
  const jsonLd = jobPostingJsonLd(job, appBaseUrl());

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      {closed ? (
        <div className="rounded-2xl border border-border bg-surface-elevated p-8 text-center">
          <h1 className="font-display text-2xl text-ink">This vacancy is no longer active</h1>
          <p className="mt-2 text-ink-muted">
            Status: {job.status}. Try a fresh search for similar roles.
          </p>
          <Link href="/search" className="mt-6 inline-block text-accent hover:underline">
            Back to search
          </Link>
        </div>
      ) : (
        <>
          <p className="text-sm text-ink-muted">{job.sourceDomain}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink">{job.title}</h1>
          <p className="mt-1 text-lg text-ink-muted">{job.employerName}</p>
          <div className="mt-4 flex gap-4">
            <BookmarkButton jobId={job.id} title={job.title} />
            <ReportJobButton jobId={job.id} />
          </div>
          <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-muted">Location</dt>
              <dd>{job.locationLabel}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Salary</dt>
              <dd>{job.salaryLabel}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Posted</dt>
              <dd>{formatDate(job.employerPublishedAt)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Last checked</dt>
              <dd>{formatDate(job.lastVerifiedAt)}</dd>
            </div>
          </dl>
          {job.descriptionSummary && (
            <section className="mt-8">
              <h2 className="font-display text-lg text-ink">Summary</h2>
              <p className="mt-2 whitespace-pre-wrap text-ink-muted">{job.descriptionSummary}</p>
            </section>
          )}
          <p className="mt-4 text-sm text-ink-muted">{job.matchExplanation}</p>
          <AdSlot placement="job_detail" />
          {job.applyState === "open" ? (
            <Link
              href={`/jobs/${job.id}/apply`}
              className="mt-8 inline-flex rounded-xl bg-accent px-6 py-3 font-medium text-slate-950"
            >
              Apply on original site
            </Link>
          ) : (
            <p className="mt-8 rounded-lg border border-border bg-surface/50 p-4 text-ink-muted">
              Applications are closed at the source ({job.applyState}).
            </p>
          )}
        </>
      )}
    </article>
  );
}