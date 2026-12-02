import { expect, test } from "@playwright/test";
import {
  readJobFixture,
  restoreJobFixture,
  runWorkerOnce,
  setJobClosed,
} from "../helpers/fixture";

const CLOSURE_SLUG = "remote-ca-002";
const KEEP_VISIBLE = /Warehouse Associate|Ingénieure/i;

test.describe("lifecycle.closure", () => {
  let original: Record<string, unknown>;

  test.beforeAll(async () => {
    original = await readJobFixture(CLOSURE_SLUG);
  });

  test.afterAll(async () => {
    await restoreJobFixture(CLOSURE_SLUG, { ...original, status: "active" });
    await runWorkerOnce();
  });

  test("closed fixture job disappears from search and detail shows inactive", async ({
    page,
  }) => {
    await page.goto("/search?workplace=remote&residence=CA&include_unspecified=false");
    const listing = page.getByRole("link", { name: /Customer Success Associate/i });
    await expect(listing).toBeVisible();
    const href = await listing.getAttribute("href");
    const jobId = href?.replace("/jobs/", "") ?? "";

    await setJobClosed(CLOSURE_SLUG);
    await runWorkerOnce();

    await page.goto("/search?workplace=remote&residence=CA&include_unspecified=false");
    await expect(
      page.getByRole("link", { name: /Customer Success Associate/i }),
    ).toHaveCount(0);

    await page.goto(`/jobs/${jobId}`);
    await expect(page.getByText(/no longer active/i)).toBeVisible();

    await page.goto("/search?q=Warehouse");
    await expect(page.getByRole("link", { name: KEEP_VISIBLE }).first()).toBeVisible();
  });
});