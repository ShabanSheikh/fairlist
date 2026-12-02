import { URL } from "node:url";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "0.0.0.0",
]);

function isPrivateIpv4(host: string): boolean {
  const parts = host.split(".").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) {
    return false;
  }
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

function normalizeHost(hostname: string): string {
  return hostname.toLowerCase().replace(/\.$/, "");
}

export type ApplyUrlValidation =
  | { ok: true; host: string; href: string }
  | { ok: false; reason: string };

export function parseHttpUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      return null;
    }
    return u;
  } catch {
    return null;
  }
}

export function isBlockedHost(hostname: string): boolean {
  const host = normalizeHost(hostname);
  if (BLOCKED_HOSTNAMES.has(host)) return true;
  if (host.endsWith(".localhost") || host.endsWith(".local")) return true;
  if (host.includes(":")) {
    const bare = host.replace(/^\[/, "").replace(/\]$/, "");
    if (bare === "::1") return true;
  }
  if (isPrivateIpv4(host)) return true;
  return false;
}

export function hostMatchesApproved(
  hostname: string,
  approvedHosts: string[],
): boolean {
  const host = normalizeHost(hostname);
  return approvedHosts.some((entry) => {
    const pattern = normalizeHost(entry);
    if (!pattern) return false;
    return host === pattern || host.endsWith(`.${pattern}`);
  });
}

export function validateApplyUrl(
  raw: string,
  approvedHosts: string[],
): ApplyUrlValidation {
  const parsed = parseHttpUrl(raw);
  if (!parsed) {
    return { ok: false, reason: "invalid_url" };
  }
  const host = normalizeHost(parsed.hostname);
  if (approvedHosts.length > 0) {
    if (!hostMatchesApproved(host, approvedHosts)) {
      return { ok: false, reason: "host_not_approved" };
    }
    return { ok: true, host, href: parsed.href };
  }
  if (isBlockedHost(host)) {
    return { ok: false, reason: "blocked_host" };
  }
  return { ok: true, host, href: parsed.href };
}