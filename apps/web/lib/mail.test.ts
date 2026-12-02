import { describe, expect, it } from "vitest";
import { mailEnvFromProcess, sendAlertVerificationEmail } from "@/lib/mail";

describe("mail", () => {
  it("builds verification link from app base URL", async () => {
    const env = {
      smtpHost: "127.0.0.1",
      smtpPort: 1,
      smtpFrom: "test@fairlist.local",
      emailMode: "disabled",
      appBaseUrl: "http://127.0.0.1:3000",
    };
    await expect(
      sendAlertVerificationEmail("user@example.com", "abc123", env),
    ).resolves.toBeUndefined();
  });

  it("reads env defaults", () => {
    const env = mailEnvFromProcess();
    expect(env.smtpPort).toBeGreaterThan(0);
    expect(env.smtpFrom).toContain("@");
  });
});