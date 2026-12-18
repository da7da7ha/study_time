import { describe, expect, it } from "vitest";
import { groupByType, nextChapter, studiedIds, subjectCode } from "./progress";

const chapter = (type: string, title: string) => ({ id: `L2/Semestre1/BD/${type}/${title}`, title });
const c1 = chapter("Cours", "Chapitre 1");
const c2 = chapter("Cours", "Chapitre 2");
const tp = chapter("TP", "TP 1");
const subject = { id: "L2/Semestre1/BD", name: "Bases de données", chapters: [c1, tp, c2] };
const session = (chapterId: string | null) => ({ chapterId, endedAt: 1, minutes: 25 });

describe("subjectCode", () => {
  it("uses the first letters of the main words", () => {
    expect(subjectCode("Bases de données")).toBe("BD");
    expect(subjectCode("Programmation orientée objet")).toBe("POO");
    expect(subjectCode("Programmation C")).toBe("PC");
    expect(subjectCode("Introduction à l'algèbre")).toBe("IA");
  });

  it("uses the first three letters of a single word, without accents", () => {
    expect(subjectCode("Réseaux")).toBe("RES");
    expect(subjectCode("IoT")).toBe("IOT");
  });
});

describe("studiedIds", () => {
  it("lists each chapter with a finished session once and ignores sessions without a chapter", () => {
    expect([...studiedIds([session(c1.id), session(c1.id), session(null)])]).toEqual([c1.id]);
  });
});

describe("groupByType", () => {
  it("reads the type from the chapter id and keeps the order", () => {
    expect(groupByType(subject)).toEqual([
      { type: "Cours", chapters: [c1, c2] },
      { type: "TP", chapters: [tp] },
    ]);
  });
});

describe("nextChapter", () => {
  it("gives the first chapter not studied yet, then starts over", () => {
    expect(nextChapter(subject, new Set([c1.id]))).toBe(tp);
    expect(nextChapter(subject, new Set([c1.id, c2.id, tp.id]))).toBe(c1);
    expect(nextChapter({ ...subject, chapters: [] }, new Set())).toBeNull();
  });
});
