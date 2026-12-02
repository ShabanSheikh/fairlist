import Link from "next/link";
import type { JobListItem } from "@/lib/jobs";
import { formatDate } from "@/lib/utils";
import { BookmarkButton } from "@/components/BookmarkButton";
import { ReportJobButton } from "@/components/ReportJobButton";

type Props = { job: JobListItem; isNew?: boolean };

export function JobCard({ job, isNew }: Props) {
  return (
    <article
      className="rounded-2xl border border-border bg-surface-elevated p-5 shadow-card"
      data-new={isNew ? "true" : undefined}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {isNew && (
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-accent">
              New since last visit
            </p>
          )}
          <h2 className="font-display text-lg font-semibold text-ink">
            <Link href={`/jobs/${job.id}`} className="hover:text-accent">
              {job.title}
            </Link>
          </h2>
          <p className="text-sm text-ink-muted">{job.employerName}</p>
        </div>
        <div className="flex gap-3">
          <BookmarkButton jobId={job.id} title={job.title} />
          <ReportJobButton jobId={job.id} />
        </div>
      </div>
      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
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
        <div className="sm:col-span-2">
          <dt className="text-ink-muted">Source</dt>
          <dd>{job.sourceDomain}</dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-ink-muted">{job.matchExplanation}</p>
      <div className="mt-4">
        <Link
          href={job.applyPath}
          className="inline-flex rounded-lg bg-accent px-4 py-2 text-sm font-medium text-slate-950"
        >
          Apply on source site
        </Link>
      </div>
    </article>
  );
}