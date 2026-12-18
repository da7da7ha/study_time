"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SearchError, Track } from "./search";

export type Search =
  | { status: "idle" | "loading" }
  | { status: "error"; error: SearchError }
  | { status: "done"; tracks: Track[] };

/** One search at a time. Results live in memory only. */
export function useSearch() {
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  const run = useCallback(async (text: string) => {
    request.current?.abort();
    const current = new AbortController();
    request.current = current;
    setSearch({ status: "loading" });
    let next: Search;
    try {
      const response = await fetch(`/api/music/search?${new URLSearchParams({ q: text })}`, { signal: current.signal });
      const body = await response.json();
      next = response.ok
        ? { status: "done", tracks: (body as { tracks: Track[] }).tracks }
        : { status: "error", error: (body as { error: SearchError }).error };
    } catch {
      next = { status: "error", error: "unavailable" };
    }
    // A newer search may have replaced this one.
    if (!current.signal.aborted) setSearch(next);
  }, []);

  return { search, run };
}
