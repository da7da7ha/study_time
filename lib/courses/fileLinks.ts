import type { CourseFile } from "./catalog";

const WORDS = { chapter: "chapitre|chapter|chap|ch|seance|cours", exercise: "td|serie", lab: "tp|lab" };
const KINDS = Object.entries(WORDS).map(([kind, words]) => ({
  kind,
  pattern: new RegExp(`(?:^|[^a-z])(?:${words})[\\s_.-]*(\\d{1,2})(?!\\d)`),
}));

type Tag = { kind: string; number: number };

/** "TD2 Correction" is about exercise 2. Null when the name does not say. */
function tagOf({ title, type }: CourseFile): Tag | null {
  const name = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  if (type === "Examen") {
    const year = /20(\d\d)/.exec(name) ?? /(?:^|\D)(\d\d)[ -]\d\d(?:\D|$)/.exec(name);
    return year && { kind: "exam", number: Number(year[1]) };
  }
  for (const { kind, pattern } of KINDS) {
    const match = pattern.exec(name);
    if (match) return { kind, number: Number(match[1]) };
  }
  return null;
}

/**
 * Which files of one subject belong together, guessed from their names: chapter 1 to chapter 2,
 * chapter 2 to its exercises and lab, an exercise to its correction, the exams of one year.
 * Pairs of positions in the list.
 */
export function fileLinks(files: readonly CourseFile[]): [number, number][] {
  const links: [number, number][] = [];
  const groups = new Map<string, Tag & { members: number[] }>();
  files.forEach((file, i) => {
    const tag = tagOf(file);
    if (!tag) return;
    const key = `${tag.kind} ${tag.number}`;
    const group = groups.get(key) ?? { ...tag, members: [] };
    const last = group.members.at(-1);
    if (last !== undefined) links.push([last, i]);
    group.members.push(i);
    groups.set(key, group);
  });

  for (const kind of [...KINDS.map((k) => k.kind), "exam"]) {
    const inOrder = [...groups.values()].filter((g) => g.kind === kind).sort((a, b) => a.number - b.number);
    inOrder.slice(1).forEach((group, i) => links.push([inOrder[i].members[0], group.members[0]]));
  }
  const numbers = new Set([...groups.values()].map((g) => g.number));
  for (const number of numbers) {
    const same = KINDS.flatMap(({ kind }) => groups.get(`${kind} ${number}`) ?? []);
    same.slice(1).forEach((group, i) => links.push([same[i].members[0], group.members[0]]));
  }
  return links;
}
