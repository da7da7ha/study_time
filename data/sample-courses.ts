import type { Year } from "@/lib/year";

export type Chapter = { id: string; title: string };
export type Subject = { id: string; name: string; chapters: Chapter[] };

/**
 * Placeholder data until the real course index (step 4) replaces it.
 * Ids follow the repo path format: {year}/{semester}/{subject}/{type}/{file}.
 */
function subject(year: Year, semester: string, name: string, chapters: string[]): Subject {
  const id = `${year}/${semester}/${name}`;
  return { id, name, chapters: chapters.map((title) => ({ id: `${id}/Cours/${title}`, title })) };
}

export const sampleCourses: Record<Year, Subject[]> = {
  L1: [
    subject("L1", "Semestre1", "Algorithmique", ["Chapitre 1", "Chapitre 2", "Chapitre 3"]),
    subject("L1", "Semestre1", "Analyse", ["Chapitre 1", "Chapitre 2"]),
    subject("L1", "Semestre2", "Programmation C", ["Chapitre 1", "Chapitre 2", "Chapitre 3"]),
  ],
  L2: [
    subject("L2", "Semestre1", "Structures de données", ["Chapitre 1", "Chapitre 2"]),
    subject("L2", "Semestre1", "Bases de données", ["Chapitre 1", "Chapitre 2", "Chapitre 3"]),
    subject("L2", "Semestre2", "Programmation orientée objet", ["Chapitre 1", "Chapitre 2"]),
  ],
  L3: [
    subject("L3", "Semestre1", "Génie logiciel", ["Chapitre 1", "Chapitre 2"]),
    subject("L3", "Semestre1", "Réseaux", ["Chapitre 1", "Chapitre 2", "Chapitre 3"]),
    subject("L3", "Semestre2", "Développement web", ["Chapitre 1", "Chapitre 2"]),
  ],
};

export function findChapter(year: Year, chapterId: string | undefined): { subject: Subject; chapter: Chapter } | null {
  if (!chapterId) return null;
  for (const subject of sampleCourses[year]) {
    const chapter = subject.chapters.find((c) => c.id === chapterId);
    if (chapter) return { subject, chapter };
  }
  return null;
}
