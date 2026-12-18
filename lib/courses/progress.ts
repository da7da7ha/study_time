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
