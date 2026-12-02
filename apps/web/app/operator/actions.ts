"use server";

import { redirect } from "next/navigation";
import {
  bootstrapOperator,
  loginOperator,
  logoutOperator,
  requireOperator,
} from "@/lib/auth";
import { setSourcePaused } from "@/lib/operator-data";

export async function operatorLoginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const ok = await loginOperator(email, password);
  if (!ok) {
    redirect("/operator?error=invalid");
  }
  redirect("/operator/dashboard");
}

export async function operatorBootstrapAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const result = await bootstrapOperator(token, email, password);
  if (!result.ok) {
    redirect(`/operator?error=${encodeURIComponent(result.error)}`);
  }
  await loginOperator(email, password);
  redirect("/operator/dashboard");
}

export async function operatorLogoutAction() {
  await logoutOperator();
  redirect("/operator");
}

export async function toggleSourcePausedAction(sourceId: string, paused: boolean) {
  await requireOperator();
  await setSourcePaused(sourceId, paused);
}

export async function toggleSourcePausedFormAction(formData: FormData) {
  const sourceId = String(formData.get("sourceId") ?? "");
  const paused = formData.get("paused") === "1";
  await toggleSourcePausedAction(sourceId, paused);
}