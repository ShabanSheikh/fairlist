import { expect, test } from "@playwright/test";

test.describe("lifecycle.search_and_apply", () => {
  test("find job, apply redirects to fixture vacancy id", async ({ page }) => {
    await page.goto("/search?q=Ing%C3%A9nieure");
    await expect(page.getByRole("link", { name: /Ingénieure/i })).toBeVisible();

    const jobLink = page.getByRole("link", { name: /Ingénieure/i }).first();
    const href = await jobLink.getAttribute("href");
    const jobId = href?.split("/jobs/")[1]?.split("?")[0] ?? "";
    expect(jobId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );

    await jobLink.click();
    const apply = page.getByRole("link", { name: /Apply on original site/i });
    await expect(apply).toBeVisible();
    await apply.focus();

    const redirectResp = await page.request.get(`/jobs/${jobId}/apply`, {
      maxRedirects: 0,
    });
    expect(redirectResp.status()).toBe(302);
    const location = redirectResp.headers()["location"] ?? "";
    expect(location).toContain("eng-montreal-001");

    await apply.click();
    await page.waitForURL(/eng-montreal-001/, { timeout: 15_000 });
    expect(page.url()).toContain("eng-montreal-001");
    await expect(page.locator("#vacancy-id")).toHaveText("eng-montreal-001");
  });

  test("warehouse role discoverable via search", async ({ page }) => {
    await page.goto("/search?q=Warehouse");
    await expect(page.getByRole("link", { name: /Warehouse Associate/i }).first()).toBeVisible();
  });
});