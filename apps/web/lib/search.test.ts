import { describe, expect, it } from "vitest";
import { buildSearchQuery, parseSearchParams } from "@/lib/search";

describe("parseSearchParams", () => {
  it("defaults include_unspecified to true", () => {
    const p = parseSearchParams({});
    expect(p.include_unspecified).toBe(true);
  });

  it("parses strict include_unspecified=false", () => {
    const p = parseSearchParams({ include_unspecified: "false" });
    expect(p.include_unspecified).toBe(false);
  });
});

describe("buildSearchQuery", () => {
  it("excludes unspecified workplace when strict", () => {
    const filters = parseSearchParams({
      workplace: "remote",
      include_unspecified: "false",
    });
    const built = buildSearchQuery(filters);
    expect(built.where.some((w) => w.includes("workplace"))).toBe(true);
  });

  it("adds ternary visa filter", () => {
    const filters = parseSearchParams({ visa: "yes", include_unspecified: "false" });
    const built = buildSearchQuery(filters);
    expect(built.where.join(" ")).toMatch(/visa_sponsorship/);
  });

  it("never orders by salary across currencies", () => {
    const filters = parseSearchParams({ sort: "relevance" });
    const built = buildSearchQuery(filters);
    expect(built.orderBy.toLowerCase()).not.toContain("salary");
  });

  it("experience_min caps required years on listing", () => {
    const filters = parseSearchParams({ experience_min: "0" });
    const built = buildSearchQuery(filters);
    expect(built.where.join(" ")).toMatch(/experience_years_min <=/);
  });
});