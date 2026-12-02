import { expect, test } from "@playwright/test";

test.describe("report", () => {
  test("submit report on a job", async ({ page }) => {
    await page.goto("/search?q=Warehouse");
    const jobLink = page.getByRole("link", { name: /Warehouse Associate/i }).first();
    await jobLink.click();
    await page.waitForURL(/\/jobs\/[0-9a-f-]{36}$/i);

    await page.getByRole("button", { name: "Report" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "misleading" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});