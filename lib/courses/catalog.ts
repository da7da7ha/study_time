import { subjectCodes } from "@/data/subject-codes";

/** In the order they appear on a subject's page. */
export const fileTypes = ["Cours", "TD", "TP", "Correction", "Examen", "Résumé"] as const;
export type FileType = (typeof fileTypes)[number];

/** One entry of public/data/courses-*.json. See docs/course-layout.md. */
export type CourseFile = {
  id: string;
  semester: number | null;
  subject: string;
  type: FileType;
  title: string;
  size: number;
  archived: boolean;
  link: string;
};

export type Subject = {
  /** Folder path, e.g. "L1/Semestre1/Algebre". */
  id: string;
  /** Page address, e.g. "s1-algebre". */
  slug: string;
  code: string;
  name: string;
  semester: number | null;
  files: CourseFile[];
  /** Earlier years' versions. They never count in the progress. */
  older: CourseFile[];
};

const SMALL_WORDS = new Set(["a", "au", "aux", "avec", "d", "de", "des", "du", "en", "et", "l", "la", "le", "les", "pour"]);

export function withoutAccents(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "");
}

/** First letters of the main words, or the start of a single word. */
export function autoCode(name: string): string {
  const words = withoutAccents(name)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w && !SMALL_WORDS.has(w.toLowerCase()));
  const code = words.length === 1 ? words[0].slice(0, 3) : words.slice(0, 3).map((w) => w[0]).join("");
  return code.toUpperCase();
}

export function toSubjects(files: readonly CourseFile[]): Subject[] {
  const subjects = new Map<string, Subject>();
  for (const file of files) {
    const { semester, subject: folder } = file;
    const year = file.id.slice(0, file.id.indexOf("/"));
    const id = semester ? `${year}/Semestre${semester}/${folder}` : `${year}/${folder}`;
    let subject = subjects.get(id);
    if (!subject) {
      const name = folder.replace(/[-_]+/g, " ");
      const slug = withoutAccents(name).toLowerCase().replace(/[^a-z0-9]+/g, "-");
      subject = {
        id,
        slug: semester ? `s${semester}-${slug}` : slug,
        code: subjectCodes[id] ?? autoCode(name),
        name,
        semester,
        files: [],
        older: [],
      };
      subjects.set(id, subject);
    }
    (file.archived ? subject.older : subject.files).push(file);
  }
  return [...subjects.values()].sort((a, b) => (a.semester ?? 0) - (b.semester ?? 0));
}

/** L3 gives a single group whose semester is null. */
export function bySemester(subjects: readonly Subject[]): { semester: number | null; subjects: Subject[] }[] {
  return [...new Set(subjects.map((s) => s.semester))].map((semester) => ({
    semester,
    subjects: subjects.filter((s) => s.semester === semester),
  }));
}

export function semestersOf(subjects: readonly Subject[]): number[] {
  return [...new Set(subjects.flatMap((s) => s.semester ?? []))];
}

export function findFile(subjects: readonly Subject[], id: string | undefined): { subject: Subject; file: CourseFile } | null {
  if (!id) return null;
  for (const subject of subjects) {
    const file = subject.files.find((f) => f.id === id) ?? subject.older.find((f) => f.id === id);
    if (file) return { subject, file };
  }
  return null;
}
