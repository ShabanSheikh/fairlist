import { describe, expect, it } from "vitest";
import {
  hostMatchesApproved,
  isBlockedHost,
  validateApplyUrl,
} from "@/lib/url-safety";

describe("url-safety", () => {
  it("blocks localhost when not on approved list", () => {
    const result = validateApplyUrl("http://localhost/job", ["trusted.org"]);
    expect(result.ok).toBe(false);
  });

  it("allows operator-approved fixture hosts including loopback", () => {
    const result = validateApplyUrl("http://127.0.0.1:8099/jobs/x/apply", [
      "127.0.0.1",
    ]);
    expect(result.ok).toBe(true);
  });

  it("requires approved host match", () => {
    const result = validateApplyUrl("https://careers.example.com/apply/1", [
      "example.com",
    ]);
    expect(result.ok).toBe(true);
  });

  it("rejects host not in approved list when list is non-empty", () => {
    const result = validateApplyUrl("https://evil.example/apply", [
      "trusted.org",
    ]);
    expect(result.ok).toBe(false);
  });

  it("matches subdomain of approved host", () => {
    expect(hostMatchesApproved("jobs.trusted.org", ["trusted.org"])).toBe(true);
  });

  it("detects private ipv4", () => {
    expect(isBlockedHost("192.168.1.5")).toBe(true);
  });
});