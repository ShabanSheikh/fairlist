/**
 * Prerequisites (not started by Playwright):
 * - Postgres on DATABASE_URL (default :5433) with 001_init applied
 * - fixture-source on FIXTURE_SOURCE_BASE (default :8099)
 * - Worker has ingested at least once (run: cd worker && python -m fairlist_worker once)
 *
 * CI builds the web app before e2e; local runs reuse an existing server when not in CI.
 */
import { request } from "@playwright/test";

export default async function globalSetup() {
  const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
  const fixtureBase =
    process.env.FIXTURE_SOURCE_BASE ?? "http://127.0.0.1:8099";

  const ctx = await request.newContext();
  try {
    const fixture = await ctx.get(`${fixtureBase}/health`);
    if (!fixture.ok()) {
      throw new Error(
        `fixture-source not ready at ${fixtureBase} — run: npm run fixture:up`,
      );
    }
    const ready = await ctx.get(`${baseUrl}/api/ready`);
    if (ready.status() !== 200 && ready.status() !== 503) {
      // ready may 503 before first crawl; health is checked by webServer
      const health = await ctx.get(`${baseUrl}/api/health`);
      if (!health.ok()) {
        throw new Error(`Web app not reachable at ${baseUrl}`);
      }
    }
  } finally {
    await ctx.dispose();
  }
}