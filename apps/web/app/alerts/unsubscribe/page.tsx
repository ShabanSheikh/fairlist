import Link from "next/link";
import { unsubscribeAlert } from "@/lib/alerts";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ token?: string }> };

export default async function UnsubscribeAlertPage({ searchParams }: Props) {
  const { token } = await searchParams;
  const ok = token ? await unsubscribeAlert(token) : false;

  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
      <h1 className="font-display text-2xl text-ink">Unsubscribe</h1>
      <p className="mt-4 text-ink-muted">
        {ok ? "You have been unsubscribed from this alert." : "Invalid unsubscribe link."}
      </p>
      <Link href="/" className="mt-6 inline-block text-accent hover:underline">
        Home
      </Link>
    </div>
  );
}