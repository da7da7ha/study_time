import type { Chapter, Subject } from "@/data/sample-courses";
import type { Session } from "@/lib/sessions";

const SMALL_WORDS = new Set(["a", "au", "aux", "avec", "d", "de", "des", "du", "en", "et", "l", "la", "le", "les", "pour"]);

/** A short label such as "BD" or "RES", used where the full name does not fit. */
export function subjectCode(name: string): string {
  const words = name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w && !SMALL_WORDS.has(w.toLowerCase()));
  const code = words.length === 1 ? words[0].slice(0, 3) : words.slice(0, 3).map((w) => w[0]).join("");
  return code.toUpperCase();
}

/** Chapters with at least one finished focus session. */
export function studiedIds(sessions: readonly Session[]): Set<string> {
  return new Set(sessions.flatMap((s) => s.chapterId ?? []));
}

/** Ids are {year}/{semester}/{subject}/{type}/{file}. */
export function groupByType(subject: Subject): { type: string; chapters: Chapter[] }[] {
  const groups = new Map<string, Chapter[]>();
  for (const chapter of subject.chapters) {
    const type = chapter.id.slice(subject.id.length + 1).split("/")[0];
    groups.set(type, [...(groups.get(type) ?? []), chapter]);
  }
  return [...groups].map(([type, chapters]) => ({ type, chapters }));
}

export function nextChapter(subject: Subject, studied: ReadonlySet<string>): Chapter | null {
  return subject.chapters.find((c) => !studied.has(c.id)) ?? subject.chapters[0] ?? null;
}
