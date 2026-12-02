import {
  operatorBootstrapAction,
  operatorLoginAction,
} from "@/app/operator/actions";

type Props = { needsBootstrap: boolean };

export function OperatorLoginForm({ needsBootstrap }: Props) {
  if (needsBootstrap) {
    return (
      <form action={operatorBootstrapAction} className="mx-auto max-w-md space-y-4 rounded-xl border border-border bg-surface-elevated p-6">
        <h1 className="font-display text-xl text-ink">Bootstrap operator</h1>
        <p className="text-sm text-ink-muted">
          No operators exist. Provide OPERATOR_BOOTSTRAP_TOKEN from the server environment.
        </p>
        <label className="block text-sm">
          Bootstrap token
          <input name="token" type="password" required className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" />
        </label>
        <label className="block text-sm">
          Email
          <input name="email" type="email" required className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" />
        </label>
        <label className="block text-sm">
          Password
          <input name="password" type="password" required minLength={12} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" />
        </label>
        <button type="submit" className="w-full rounded-lg bg-accent py-2 font-medium text-slate-950">
          Create operator
        </button>
      </form>
    );
  }

  return (
    <form action={operatorLoginAction} className="mx-auto max-w-md space-y-4 rounded-xl border border-border bg-surface-elevated p-6">
      <h1 className="font-display text-xl text-ink">Operator login</h1>
      <label className="block text-sm">
        Email
        <input name="email" type="email" required className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" />
      </label>
      <label className="block text-sm">
        Password
        <input name="password" type="password" required className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" />
      </label>
      <button type="submit" className="w-full rounded-lg bg-accent py-2 font-medium text-slate-950">
        Sign in
      </button>
    </form>
  );
}