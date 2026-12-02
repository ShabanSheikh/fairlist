import { describe, expect, it } from "vitest";
import { formatSalary, salarySortKey } from "@/lib/salary";

describe("salary display", () => {
  it("shows undisclosed when not disclosed", () => {
    expect(
      formatSalary({
        min: null,
        max: null,
        currency: null,
        period: null,
        disclosed: false,
      }),
    ).toBe("Salary undisclosed");
  });

  it("formats range with currency and period", () => {
    expect(
      formatSalary({
        min: 50000,
        max: 70000,
        currency: "usd",
        period: "year",
        disclosed: true,
      }),
    ).toContain("USD");
  });
});

describe("salarySortKey", () => {
  it("returns null for incomparable currency", () => {
    expect(
      salarySortKey(
        { currency: "USD", period: "year" },
        { currency: "EUR", period: "year" },
      ),
    ).toBeNull();
  });

  it("returns true for same currency and period", () => {
    expect(
      salarySortKey(
        { currency: "USD", period: "year" },
        { currency: "USD", period: "year" },
      ),
    ).toBe(true);
  });
});