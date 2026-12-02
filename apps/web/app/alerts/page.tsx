import { AlertsForm } from "@/components/AlertsForm";

export default function AlertsPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl text-ink">Email alerts</h1>
      <p className="mt-2 text-ink-muted">
        Verified-email alerts for saved searches (optional). Email is not sent until you confirm the
        verification link.
      </p>
      <div className="mt-8">
        <AlertsForm />
      </div>
    </div>
  );
}