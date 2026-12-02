import { expect, test } from "@playwright/test";

test.describe("operator_forbidden", () => {
  test("unauthenticated dashboard blocked", async ({ page }) => {
    await page.goto("/operator/dashboard");
    await expect(page).toHaveURL(/\/operator$/);
    await expect(
      page.getByRole("heading", { name: /Operator login|Bootstrap operator/i }),
    ).toBeVisible();
    await expect(page.getByText("Operator dashboard")).toHaveCount(0);
  });

  test("dashboard HTML never served without session", async ({ request }) => {
    const res = await request.get("/operator/dashboard", { maxRedirects: 0 });
    expect([307, 308, 302, 303]).toContain(res.status());
    const location = res.headers().location ?? "";
    expect(location).toMatch(/\/operator$/);
  });
});