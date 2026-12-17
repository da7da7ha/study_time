"use client";

import { createStore } from "./storage";

export const years = ["L1", "L2", "L3"] as const;
export type Year = (typeof years)[number];

export function isYear(value: unknown): value is Year {
  return years.includes(value as Year);
}

export const yearStore = createStore<Year | null>("study_time.year", (raw) => (isYear(raw) ? raw : null), null);
