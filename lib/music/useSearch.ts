"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SearchAnswer, SearchError } from "./search";

export type Search =
  | { status: "idle" | "loading" }
  | { status: "error"; error: SearchError }
  | ({ status: "done" } & SearchAnswer);

/** One search at a time. Results live in memory only and disappear when they expire. */
export function useSearch() {
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (search.status !== "done") return;
    const id = window.setTimeout(() => setSearch({ status: "idle" }), search.expiresAt - Date.now());
    return () => window.clearTimeout(id);
  }, [search]);

  const run = useCallback(async (query: string) => {
    request.current?.abort();
    const current = new AbortController();
    request.current = current;
    setSearch({ status: "loading" });
    let next: Search;
    try {
      const response = await fetch(`/api/music/search?${new URLSearchParams({ q: query })}`, { signal: current.signal });
      const body = await response.json();
      next = response.ok ? { status: "done", ...(body as SearchAnswer) } : { status: "error", error: (body as { error: SearchError }).error };
    } catch {
      next = { status: "error", error: "unavailable" };
    }
    if (!current.signal.aborted) setSearch(next);
  }, []);

  return { search, run };
}
