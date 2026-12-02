export type SalaryParts = {
  min: number | null;
  max: number | null;
  currency: string | null;
  period: string | null;
  disclosed: boolean;
};

export type SalarySortKey = {
  currency: string;
  period: string;
};

/** Salaries are never ranked across different currency or pay period. */
export function salarySortKey(
  a: SalarySortKey,
  b: SalarySortKey,
): boolean | null {
  if (a.currency !== b.currency || a.period !== b.period) {
    return null;
  }
  return true;
}

export function formatSalary(parts: SalaryParts): string {
  if (!parts.disclosed || (parts.min == null && parts.max == null)) {
    return "Salary undisclosed";
  }
  const currency = parts.currency?.toUpperCase() ?? "";
  const period = parts.period ? ` / ${parts.period}` : "";
  if (parts.min != null && parts.max != null && parts.min !== parts.max) {
    return `${currency} ${formatAmount(parts.min)} – ${formatAmount(parts.max)}${period}`.trim();
  }
  const value = parts.max ?? parts.min;
  if (value == null) {
    return "Salary undisclosed";
  }
  return `${currency} ${formatAmount(value)}${period}`.trim();
}

function formatAmount(n: number): string {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(n);
}

export function buildMatchExplanation(facts: {
  country?: string | null;
  workplace?: string | null;
  visa?: string | null;
  skills?: string[];
}): string {
  const bits: string[] = [];
  if (facts.workplace && facts.workplace !== "unspecified") {
    bits.push(`${facts.workplace} workplace`);
  }
  if (facts.country) {
    bits.push(`based in ${facts.country}`);
  }
  if (facts.visa === "yes") {
    bits.push("visa sponsorship indicated");
  }
  if (facts.skills?.length) {
    bits.push(`skills: ${facts.skills.slice(0, 3).join(", ")}`);
  }
  return bits.length > 0 ? bits.join(" · ") : "Matches your search filters";
}