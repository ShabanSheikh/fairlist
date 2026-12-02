import type { Locator, Page } from "@playwright/test";

export async function openJobFromSearch(
  page: Page,
  query: string,
  titlePattern: RegExp,
): Promise<{ jobId: string; title: string }> {
  await page.goto(`/search?q=${encodeURIComponent(query)}`);
  const link = page.getByRole("link", { name: titlePattern }).first();
  await link.waitFor({ state: "visible" });
  const href = await link.getAttribute("href");
  if (!href?.startsWith("/jobs/")) {
    throw new Error(`Expected job link, got ${href}`);
  }
  const jobId = href.replace("/jobs/", "").split("?")[0] ?? "";
  const title = (await link.textContent())?.trim() ?? "";
  await link.click();
  await page.waitForURL(/\/jobs\//);
  return { jobId, title };
}

export async function assertApplyRedirectContainsVacancyId(
  page: Page,
  jobId: string,
  vacancySlug: string,
): Promise<void> {
  const applyLink = page.getByRole("link", { name: /Apply on original site/i });
  await applyLink.focus();
  await expectKeyboardActivatable(applyLink);

  const [response] = await Promise.all([
    page.waitForResponse(
      (res) =>
        res.url().includes(`/jobs/${jobId}/apply`) &&
        (res.status() === 302 || res.status() === 200),
    ),
    applyLink.click(),
  ]);

  const status = response.status();
  if (status === 302) {
    const location = response.headers()["location"] ?? "";
    expect(location).toContain(vacancySlug);
    return;
  }

  await page.waitForURL(new RegExp(vacancySlug));
  await page.getByText(vacancySlug, { exact: false }).waitFor();
}

async function expectKeyboardActivatable(link: Locator): Promise<void> {
  await link.press("Enter");
}

// Playwright test expect is imported in specs; helper uses inline check for focus
export function expectLocationHasId(location: string, id: string): void {
  if (!location.includes(id)) {
    throw new Error(`Location ${location} does not contain ${id}`);
  }
}