"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MusicQuery, SearchError, Track } from "./search";

export type Search =
  | { status: "idle" | "loading" }
  | { status: "error"; error: SearchError }
  | { status: "done"; tracks: Track[] };

/** One search at a time. Results live in memory only. */
export function useSearch() {
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  /** Gives the tracks found, or null when there are none to use: an error, or a newer search. */
  const run = useCallback(async (query: MusicQuery): Promise<Track[] | null> => {
    request.current?.abort();
    const current = new AbortController();
    request.current = current;
    setSearch({ status: "loading" });
    const params = new URLSearchParams("station" in query ? { station: query.station } : { q: query.text });
    let next: Search;
    try {
      const response = await fetch(`/api/music/search?${params}`, { signal: current.signal });
      const body = await response.json();
      next = response.ok
        ? { status: "done", tracks: (body as { tracks: Track[] }).tracks }
        : { status: "error", error: (body as { error: SearchError }).error };
    } catch {
      next = { status: "error", error: "unavailable" };
    }
    if (current.signal.aborted) return null;
    setSearch(next);
    return next.status === "done" ? next.tracks : null;
  }, []);

  return { search, run };
}
