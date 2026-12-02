import { expect, test } from "@playwright/test";

test.describe("mobile_viewport", () => {
  test("filters and apply are visible at 390x844", async ({ page }) => {
    await page.goto("/search?q=Warehouse");
    const filterForm = page.locator("aside form").first();
    await expect(filterForm).toBeVisible();
    const filterBox = await filterForm.boundingBox();
    expect(filterBox).not.toBeNull();
    if (filterBox) {
      expect(filterBox.width).toBeLessThanOrEqual(390);
      expect(filterBox.y).toBeGreaterThanOrEqual(0);
      expect(filterBox.y + filterBox.height).toBeLessThanOrEqual(844 + 200);
    }

    await page.getByRole("link", { name: /Warehouse Associate/i }).first().click();
    const apply = page
      .getByRole("main")
      .getByRole("link", { name: /Apply on original site|Apply on source site/i })
      .first();
    await expect(apply).toBeVisible();
    await expect(apply).toBeInViewport();
    const applyBox = await apply.boundingBox();
    expect(applyBox).not.toBeNull();
    if (applyBox) {
      expect(applyBox.height).toBeGreaterThan(0);
      expect(applyBox.y + applyBox.height).toBeLessThanOrEqual(844);
    }
  });
});