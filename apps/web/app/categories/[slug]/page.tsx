import Link from "next/link";
import { notFound } from "next/navigation";
import { countActiveByCategory } from "@/lib/jobs";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const total = await countActiveByCategory(slug);
  if (total === 0) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl text-ink">{slug}</h1>
      <p className="mt-2 text-ink-muted">{total.toLocaleString()} active vacancies in this category.</p>
      <Link
        href={`/search?category=${encodeURIComponent(slug)}`}
        className="mt-6 inline-block text-accent hover:underline"
      >
        View search results
      </Link>
    </div>
  );
}