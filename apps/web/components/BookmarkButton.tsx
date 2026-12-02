"use client";

import { useEffect, useState } from "react";

const KEY = "fairlist_bookmarks";

type Props = { jobId: string; title: string };

export function BookmarkButton({ jobId, title }: Props) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    try {
      const list = JSON.parse(raw) as { id: string }[];
      setSaved(list.some((b) => b.id === jobId));
    } catch {
      /* ignore */
    }
  }, [jobId]);

  function toggle() {
    const raw = localStorage.getItem(KEY);
    let list: { id: string; title: string; savedAt: string }[] = [];
    if (raw) {
      try {
        list = JSON.parse(raw);
      } catch {
        list = [];
      }
    }
    if (saved) {
      list = list.filter((b) => b.id !== jobId);
      setSaved(false);
    } else {
      list.push({ id: jobId, title, savedAt: new Date().toISOString() });
      setSaved(true);
    }
    localStorage.setItem(KEY, JSON.stringify(list));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="text-sm text-ink-muted underline-offset-2 hover:text-accent hover:underline"
      aria-pressed={saved}
    >
      {saved ? "Saved" : "Bookmark"}
    </button>
  );
}