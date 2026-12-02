import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

const root = path.resolve(__dirname, "../..");
const webDir = path.join(root, "apps/web");

export default defineConfig({
  testDir: path.join(__dirname, "specs"),
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: path.join(__dirname, "report") }]],
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  globalSetup: path.join(__dirname, "global-setup.ts"),
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 5"], viewport: { width: 390, height: 844 } },
      testMatch: /mobile\.spec\.ts/,
    },
  ],
  webServer: {
    command: "bash scripts/start-e2e.sh",
    cwd: webDir,
    url: "http://127.0.0.1:3000/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...process.env,
      ADS_ENABLED: "false",
      NEXT_PUBLIC_ADS_ENABLED: "false",
      DATABASE_URL:
        process.env.DATABASE_URL ??
        "postgresql://fairlist:fairlist_dev@127.0.0.1:5433/fairlist",
      NEXT_PUBLIC_APP_URL: "http://127.0.0.1:3000",
      OPERATOR_SESSION_SECRET: "local-dev-operator-secret-change-me-32ch",
      SMTP_HOST: process.env.SMTP_HOST ?? "127.0.0.1",
      SMTP_PORT: process.env.SMTP_PORT ?? "1025",
      EMAIL_MODE: "capture",
    },
  },
});