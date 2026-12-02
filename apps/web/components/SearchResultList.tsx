"use client";

import { useEffect, useMemo, useState } from "react";
import type { JobListItem } from "@/lib/jobs";
import { JobCard } from "@/components/JobCard";

const BOUNDARY_KEY = "fairlist_last_visit_at";

export function SearchResultList({ jobs }: { jobs: JobListItem[] }) {
  const [boundary, setBoundary] = useState<string | null>(null);

  useEffect(() => {
    setBoundary(localStorage.getItem(BOUNDARY_KEY));
    localStorage.setItem(BOUNDARY_KEY, new Date().toISOString());
  }, []);

  const newIds = useMemo(() => {
    if (!boundary) return new Set<string>();
    return new Set(
      jobs
        .filter((j) => j.firstSeenAt && j.firstSeenAt > boundary)
        .map((j) => j.id),
    );
  }, [jobs, boundary]);

  return (
    <ul className="space-y-4">
      {jobs.map((job) => (
        <li key={job.id}>
          <JobCard job={job} isNew={newIds.has(job.id)} />
        </li>
      ))}
    </ul>
  );
}