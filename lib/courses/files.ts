import { fileTypes, withoutAccents, type CourseFile, type FileType } from "./catalog";

export type Filter = {
  query: string;
  /** Empty means every type. */
  types: ReadonlySet<FileType>;
};

export type Group = { type: FileType; rows: { file: CourseFile; corrections: CourseFile[] }[] };

/** The exercises a title names: "TD5+6 Correction" gives TD5 and TD6, "TP04" gives TP4. */
function exercisesIn(title: string): string[] {
  return [...title.matchAll(/\b(TD|TP|Serie) ?(\d+(?:\+\d+)*)/gi)].flatMap(([, kind, numbers]) =>
    numbers.split("+").map((n) => `${kind.toUpperCase()}${Number(n)}`),
  );
}

/** Each correction with the TD or TP that has the same kind and number. The others are left out, not guessed. */
export function pairCorrections(files: readonly CourseFile[]): Map<CourseFile, CourseFile> {
  const exercises = new Map<string, CourseFile>();
  for (const file of files) {
    if (file.type !== "TD" && file.type !== "TP") continue;
    for (const name of exercisesIn(file.title)) if (!exercises.has(name)) exercises.set(name, file);
  }
  const pairs = new Map<CourseFile, CourseFile>();
  for (const file of files) {
    if (file.type !== "Correction") continue;
    const exercise = exercisesIn(file.title).map((name) => exercises.get(name)).find(Boolean);
    if (exercise) pairs.set(file, exercise);
  }
  return pairs;
}

const plain = (text: string) => withoutAccents(text).toLowerCase();

/** The rows of the table. A correction stays under its exercise whenever that exercise is shown. */
export function groupFiles(files: readonly CourseFile[], { query, types }: Filter): Group[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  const matches = (file: CourseFile) =>
    (types.size === 0 || types.has(file.type)) && words.every((word) => plain(file.title).includes(word));

  const pairs = pairCorrections(files);
  const under = (file: CourseFile) => {
    const exercise = pairs.get(file);
    return exercise && matches(exercise) ? exercise : null;
  };
  const rows = files
    .filter((file) => matches(file) && !under(file))
    .map((file) => ({ file, corrections: files.filter((other) => under(other) === file) }));

  return fileTypes
    .map((type) => ({ type, rows: rows.filter((row) => row.file.type === type) }))
    .filter((group) => group.rows.length > 0);
}

export function typesIn(files: readonly CourseFile[]): FileType[] {
  return fileTypes.filter((type) => files.some((file) => file.type === type));
}

export function formatSize(bytes: number, locale: string): string {
  const big = bytes >= 1_000_000;
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: big ? "megabyte" : "kilobyte",
    maximumFractionDigits: big ? 1 : 0,
  }).format(big ? bytes / 1_000_000 : Math.max(1, bytes / 1000));
}
