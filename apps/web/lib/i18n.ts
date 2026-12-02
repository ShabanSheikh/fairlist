const en = {
  brand: "FairList",
  tagline: "Free global job search — apply on the original vacancy page.",
  search: "Search jobs",
  apply: "Apply",
  report: "Report",
  salaryUndisclosed: "Salary undisclosed",
  lastChecked: "Last checked",
  posted: "Posted",
  source: "Source",
  noResults: "No vacancies match your filters.",
  loading: "Loading results…",
  bookmarks: "Bookmarks",
  savedSearches: "Saved searches",
  newSinceVisit: "New since your last visit",
  workplace: {
    remote: "Remote",
    hybrid: "Hybrid",
    onsite: "On-site",
    unspecified: "Workplace not specified",
  },
  ternary: {
    yes: "Yes",
    no: "No",
    unspecified: "Not specified",
  },
} as const;

export type I18nDict = typeof en;

let dict: I18nDict = en;

export function t<K extends keyof I18nDict>(key: K): I18nDict[K] {
  return dict[key];
}

export function setLocale(locale: string): void {
  void locale;
  dict = en;
}

export function labels(): I18nDict {
  return dict;
}