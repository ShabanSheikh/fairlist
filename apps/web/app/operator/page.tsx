import { redirect } from "next/navigation";
import { getOperatorSession, operatorCount } from "@/lib/auth";
import { OperatorLoginForm } from "@/components/OperatorLoginForm";

export const dynamic = "force-dynamic";

export default async function OperatorPage() {
  const session = await getOperatorSession();
  if (session.isLoggedIn) {
    redirect("/operator/dashboard");
  }
  const count = await operatorCount();

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <OperatorLoginForm needsBootstrap={count === 0} />
    </div>
  );
}