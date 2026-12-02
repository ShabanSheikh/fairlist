import { expect, test } from "@playwright/test";

const AD_HOST_PATTERNS = [
  /doubleclick\.net/i,
  /googlesyndication\.com/i,
  /adservice\.google/i,
];

test.describe("ads_default_off", () => {
  test("no ad network requests and no ad slot injection", async ({ page }) => {
    const blocked: string[] = [];
    page.on("request", (req) => {
      const url = req.url();
      if (AD_HOST_PATTERNS.some((p) => p.test(url))) {
        blocked.push(url);
      }
    });

    await page.goto("/search?q=Warehouse");
    await page.waitForLoadState("networkidle");

    expect(blocked).toEqual([]);

    const adSlot = page.locator('[data-ad-slot]');
    await expect(adSlot).toHaveCount(0);

    const placeholder = page.locator('[aria-label="Advertisement placeholder"]');
    await expect(placeholder).toHaveCount(0);
  });
});