import type { Session } from "@/lib/sessions";
import type { Subject } from "./catalog";

/** A "studied" box ticked or unticked by hand, and when. */
export type Marks = Record<string, { studied: boolean; at: number }>;

/** A file is studied after a finished session or a tick. The latest of the two wins, so unticking always works. */
export function studiedIds(sessions: readonly Session[], marks: Marks): Set<string> {
  const ids = new Set(Object.keys(marks).filter((id) => marks[id].studied));
  for (const { chapterId, endedAt } of sessions) {
    if (chapterId && endedAt > (marks[chapterId]?.at ?? -Infinity)) ids.add(chapterId);
  }
  return ids;
}

export function countStudied(subject: Pick<Subject, "files">, studied: ReadonlySet<string>): { done: number; total: number } {
  return { done: subject.files.filter((f) => studied.has(f.id)).length, total: subject.files.length };
}

/** Evenly spaced points, clockwise from the top, in percent of their box. */
export function circle(count: number, radius: number): { x: number; y: number }[] {
  const round = (n: number) => Math.round(n * 100) / 100;
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count;
    return { x: round(50 + radius * Math.sin(angle)), y: round(50 - radius * Math.cos(angle)) };
  });
}
