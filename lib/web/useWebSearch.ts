"use client";

import { useCallback, useRef, useState } from "react";
import type { WebError, WebResult } from "./search";

export type WebSearch =
  | { status: "idle" | "loading" }
  | { status: "error"; error: WebError }
  | { status: "done"; results: WebResult[] };

export function useWebSearch() {
  const [search, setSearch] = useState<WebSearch>({ status: "idle" });
  const request = useRef<AbortController | null>(null);

  const run = useCallback(async (query: string) => {
    request.current?.abort();
    const current = new AbortController();
    request.current = current;
    setSearch({ status: "loading" });
    let next: WebSearch;
    try {
      const response = await fetch(`/api/web/search?${new URLSearchParams({ q: query })}`, { signal: current.signal });
      const body = await response.json();
      next = response.ok
        ? { status: "done", results: (body as { results: WebResult[] }).results }
        : { status: "error", error: (body as { error: WebError }).error };
    } catch {
      next = { status: "error", error: "unavailable" };
    }
    if (!current.signal.aborted) setSearch(next);
  }, []);

  return { search, run };
}
