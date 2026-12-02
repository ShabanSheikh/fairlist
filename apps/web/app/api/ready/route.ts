import { NextResponse } from "next/server";
import { checkDbReady } from "@/lib/db";

export async function GET() {
  const ready = await checkDbReady();
  if (!ready) {
    return NextResponse.json({ status: "not_ready" }, { status: 503 });
  }
  return NextResponse.json({ status: "ready" });
}