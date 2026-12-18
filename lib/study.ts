"use client";

import { createStore } from "./storage";
import { isYear, type Year } from "./year";

/** Id of the course file picked in "What are you studying?", remembered per year. */
export type StudyChoice = Partial<Record<Year, string>>;

const empty: StudyChoice = {};

export const studyStore = createStore<StudyChoice>(
  "study_time.study",
  (raw) => {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
    const out: StudyChoice = {};
    for (const [k, v] of Object.entries(raw)) {
      if (isYear(k) && typeof v === "string") out[k] = v;
    }
    return out;
  },
  empty,
);

export function pickChapter(year: Year, chapterId: string | undefined) {
  const next = { ...studyStore.get() };
  if (chapterId) next[year] = chapterId;
  else delete next[year];
  studyStore.set(next);
}
