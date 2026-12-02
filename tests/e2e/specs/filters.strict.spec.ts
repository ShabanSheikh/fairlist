import { expect, test } from "@playwright/test";

test.describe("filters.strict", () => {
  test("remote + residence CA finds remote-ca job", async ({ page }) => {
    await page.goto(
      "/search?workplace=remote&residence=CA&include_unspecified=false",
    );
    await expect(
      page.getByRole("link", { name: /Customer Success Associate/i }),
    ).toBeVisible();
  });

  test("worldwide=yes strict excludes CA-restricted remote job", async ({ page }) => {
    await page.goto("/search?worldwide=yes&include_unspecified=false");
    await expect(page.getByRole("link", { name: /Documentation Writer/i })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Customer Success Associate/i }),
    ).toHaveCount(0);
  });

  test("entry seniority with experience_min=0 excludes contradicted listing", async ({
    page,
  }) => {
    await page.goto(
      "/search?seniority=entry&experience_min=0&include_unspecified=false",
    );
    await expect(page.getByRole("link", { name: /Customer Success Associate/i })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Entry-Level Data Analyst/i }),
    ).toHaveCount(0);
  });
});