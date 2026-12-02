import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { query, queryOne } from "@/lib/db";

export type OperatorSession = {
  operatorId?: string;
  email?: string;
  isLoggedIn: boolean;
};

const MIN_SECRET_LENGTH = 32;

export function sessionPassword(): string {
  const secret = process.env.OPERATOR_SESSION_SECRET ?? "";
  if (secret.length < MIN_SECRET_LENGTH) {
    return "dev-only-insecure-session-secret-32chars!!";
  }
  return secret;
}

export const operatorSessionOptions: SessionOptions = {
  password: sessionPassword(),
  cookieName: "fairlist_operator_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  },
};

export async function getOperatorSession(): Promise<OperatorSession> {
  const session = await getIronSession<OperatorSession>(
    await cookies(),
    operatorSessionOptions,
  );
  if (!session.isLoggedIn) {
    return { isLoggedIn: false };
  }
  return session;
}

export async function requireOperator(): Promise<OperatorSession> {
  const session = await getOperatorSession();
  if (!session.isLoggedIn || !session.operatorId) {
    throw new Error("unauthorized");
  }
  return session;
}

export async function operatorCount(): Promise<number> {
  const row = await queryOne<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM operators`,
  );
  return Number(row?.count ?? 0);
}

export async function verifyOperatorPassword(
  email: string,
  password: string,
): Promise<{ id: string; email: string } | null> {
  const row = await queryOne<{ id: string; email: string; password_hash: string }>(
    `SELECT id, email, password_hash FROM operators WHERE email = $1`,
    [email.toLowerCase()],
  );
  if (!row) return null;
  const ok = await bcrypt.compare(password, row.password_hash);
  if (!ok) return null;
  await query(`UPDATE operators SET last_login_at = now() WHERE id = $1`, [
    row.id,
  ]);
  return { id: row.id, email: row.email };
}

export async function bootstrapOperator(
  token: string,
  email: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const expected = process.env.OPERATOR_BOOTSTRAP_TOKEN ?? "";
  if (!expected) {
    return { ok: false, error: "bootstrap_disabled" };
  }
  if (token !== expected) {
    return { ok: false, error: "invalid_token" };
  }
  const count = await operatorCount();
  if (count > 0) {
    return { ok: false, error: "operators_exist" };
  }
  const hash = await bcrypt.hash(password, 12);
  await query(
    `INSERT INTO operators (email, password_hash) VALUES ($1, $2)`,
    [email.toLowerCase(), hash],
  );
  return { ok: true };
}

export async function loginOperator(
  email: string,
  password: string,
): Promise<boolean> {
  const operator = await verifyOperatorPassword(email, password);
  if (!operator) return false;
  const session = await getIronSession<OperatorSession>(
    await cookies(),
    operatorSessionOptions,
  );
  session.operatorId = operator.id;
  session.email = operator.email;
  session.isLoggedIn = true;
  await session.save();
  return true;
}

export async function logoutOperator(): Promise<void> {
  const session = await getIronSession<OperatorSession>(
    await cookies(),
    operatorSessionOptions,
  );
  session.destroy();
}