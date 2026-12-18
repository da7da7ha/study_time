"use client";

import { createStore } from "./storage";

export type Session = {
  /** Id of a course file, e.g. "L1/Semestre2/Algebre/1-Matrices.pdf". Null when nothing was picked. */
  chapterId: string | null;
  endedAt: number;
  minutes: number;
};

function isSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    (v.chapterId === null || typeof v.chapterId === "string") &&
    typeof v.endedAt === "number" &&
    typeof v.minutes === "number"
  );
}

const empty: Session[] = [];

export const sessionsStore = createStore<Session[]>(
  "study_time.sessions",
  (raw) => (Array.isArray(raw) ? raw.filter(isSession) : null),
  empty,
);

export function recordSession(session: Session) {
  const sessions = sessionsStore.get();
  // Two open tabs can both see the same timer finish: keep only one.
  if (sessions.some((s) => s.endedAt === session.endedAt)) return;
  sessionsStore.set([...sessions, session]);
}
