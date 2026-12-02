import Link from "next/link";
import { verifyAlert } from "@/lib/alerts";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ token?: string }> };

export default async function VerifyAlertPage({ searchParams }: Props) {
  const { token } = await searchParams;
  const ok = token ? await verifyAlert(token) : false;

  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
      <h1 className="font-display text-2xl text-ink">Email verification</h1>
      <p className="mt-4 text-ink-muted">
        {ok
          ? "Your alert subscription is verified. You will receive matches when new vacancies appear."
          : "This verification link is invalid or expired."}
      </p>
      <Link href="/search" className="mt-6 inline-block text-accent hover:underline">
        Back to search
      </Link>
    </div>
  );
}