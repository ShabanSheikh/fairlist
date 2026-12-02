"use client";

import { useEffect } from "react";

export function ReturnVisitMetric() {
  useEffect(() => {
    const key = "fairlist_metrics_return";
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    void fetch("/api/metrics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "return_visit" }),
    });
  }, []);
  return null;
}