"use client";

import { useMemo } from "react";
import { studiedIds, type Marks } from "./courses/progress";
import { sessionsStore } from "./sessions";
import { createStore } from "./storage";

const empty: Marks = {};

const marksStore = createStore<Marks>(
  "study_time.studied",
  (raw) => {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
    const out: Marks = {};
    for (const [id, mark] of Object.entries(raw)) {
      if (typeof mark?.studied === "boolean" && typeof mark.at === "number") out[id] = { studied: mark.studied, at: mark.at };
    }
    return out;
  },
  empty,
);

export function markStudied(id: string, studied: boolean) {
  marksStore.set({ ...marksStore.get(), [id]: { studied, at: Date.now() } });
}

/** Ids of every studied file, from finished sessions and from the boxes ticked by hand. */
export function useStudied(): ReadonlySet<string> {
  const sessions = sessionsStore.use();
  const marks = marksStore.use();
  return useMemo(() => studiedIds(sessions, marks), [sessions, marks]);
}
