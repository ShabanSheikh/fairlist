import Link from "next/link";

type Props = {
  page: number;
  totalPages: number;
  baseParams: string;
};

export function Pagination({ page, totalPages, baseParams }: Props) {
  if (totalPages <= 1) return null;

  const prev = page > 1 ? page - 1 : null;
  const next = page < totalPages ? page + 1 : null;

  function href(p: number) {
    const qs = new URLSearchParams(baseParams);
    qs.set("page", String(p));
    return `/search?${qs.toString()}`;
  }

  return (
    <nav className="flex items-center justify-between gap-4 text-sm" aria-label="Pagination">
      {prev ? (
        <Link href={href(prev)} className="text-accent hover:underline">
          Previous
        </Link>
      ) : (
        <span className="text-ink-muted">Previous</span>
      )}
      <span className="text-ink-muted">
        Page {page} of {totalPages}
      </span>
      {next ? (
        <Link href={href(next)} className="text-accent hover:underline">
          Next
        </Link>
      ) : (
        <span className="text-ink-muted">Next</span>
      )}
    </nav>
  );
}