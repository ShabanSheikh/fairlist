import Link from "next/link";
import { notFound } from "next/navigation";
import { countActiveByCountry } from "@/lib/jobs";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ code: string }> };

export default async function CountryPage({ params }: Props) {
  const { code } = await params;
  const total = await countActiveByCountry(code);
  if (total === 0) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl text-ink">Jobs in {code.toUpperCase()}</h1>
      <p className="mt-2 text-ink-muted">{total.toLocaleString()} active vacancies indexed.</p>
      <Link
        href={`/search?country=${encodeURIComponent(code.toUpperCase())}`}
        className="mt-6 inline-block text-accent hover:underline"
      >
        View search results
      </Link>
    </div>
  );
}