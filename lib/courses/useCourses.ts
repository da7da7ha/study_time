"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Year } from "@/lib/year";
import { toSubjects, type CourseFile, type Subject } from "./catalog";

export type Courses =
  | { status: "loading"; subjects: readonly Subject[] }
  | { status: "error"; subjects: readonly Subject[] }
  | { status: "ready"; subjects: readonly Subject[] };

const loading: Courses = { status: "loading", subjects: [] };
const failed: Courses = { status: "error", subjects: [] };

const byYear = new Map<Year, Courses>();
const listeners = new Set<() => void>();

function set(year: Year, courses: Courses) {
  byYear.set(year, courses);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Only the file of the given year is downloaded, once per visit. */
export async function loadCourses(year: Year) {
  set(year, loading);
  try {
    const response = await fetch(`/data/courses-${year}.json`);
    if (!response.ok) throw new Error(String(response.status));
    const { files } = (await response.json()) as { files: CourseFile[] };
    set(year, { status: "ready", subjects: toSubjects(files) });
  } catch {
    set(year, failed);
  }
}

/** What is loaded right now, without starting a download. */
export function loadedCourses(year: Year): Courses {
  return byYear.get(year) ?? loading;
}

/** Without a year, nothing is loaded. */
export function useCourses(year: Year | null): Courses {
  useEffect(() => {
    if (year && !byYear.has(year)) void loadCourses(year);
  }, [year]);
  return useSyncExternalStore(subscribe, () => (year ? loadedCourses(year) : loading), () => loading);
}
