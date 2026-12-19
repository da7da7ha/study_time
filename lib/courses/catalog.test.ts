import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { autoCode, bySemester, findFile, semestersOf, toSubjects, type CourseFile } from "./catalog";
import { pairCorrections } from "./files";

const file = (path: string, more: Partial<CourseFile> = {}): CourseFile => {
  const parts = path.split("/");
  const semester = /^Semestre(\d)$/.exec(parts[1]);
  return {
    id: path,
    semester: semester ? Number(semester[1]) : null,
    subject: parts[semester ? 2 : 1],
    type: "Cours",
    title: path,
    size: 1,
    archived: false,
    link: "",
    ...more,
  };
};

describe("toSubjects", () => {
  const subjects = toSubjects([
    file("L1/Semestre2/Algebre/b.pdf"),
    file("L1/Semestre1/Cours-ASD-en-C/old/a.pdf", { archived: true }),
    file("L1/Semestre1/Cours-ASD-en-C/a.pdf"),
    file("L1/Semestre1/Algebre/a.pdf"),
  ]);

  it("keeps the same name in two semesters apart, first semester first", () => {
    expect(subjects.map((s) => [s.id, s.slug, s.code])).toEqual([
      ["L1/Semestre1/Cours-ASD-en-C", "s1-cours-asd-en-c", "ASD1"],
      ["L1/Semestre1/Algebre", "s1-algebre", "ALG1"],
      ["L1/Semestre2/Algebre", "s2-algebre", "ALG2"],
    ]);
  });

  it("shows folder names with spaces and changes nothing else", () => {
    expect(subjects[0].name).toBe("Cours ASD en C");
    expect(toSubjects([file("L3/Virtualization_&_Cloud/a.pdf")])[0]).toMatchObject({ name: "Virtualization & Cloud", slug: "virtualization-cloud" });
    expect(toSubjects([file("L1/Semestre2/English+French/a.pdf")])[0]).toMatchObject({ name: "English+French", slug: "s2-english-french" });
  });

  it("separates older versions from current files", () => {
    expect(subjects[0].files.map((f) => f.id)).toEqual(["L1/Semestre1/Cours-ASD-en-C/a.pdf"]);
    expect(subjects[0].older.map((f) => f.id)).toEqual(["L1/Semestre1/Cours-ASD-en-C/old/a.pdf"]);
  });

  it("groups by semester, with a single group and no semester for L3", () => {
    expect(bySemester(subjects).map((g) => [g.semester, g.subjects.length])).toEqual([[1, 2], [2, 1]]);
    const l3 = toSubjects([file("L3/ML/a.pdf"), file("L3/SOA/a.pdf")]);
    expect(bySemester(l3).map((g) => [g.semester, g.subjects.length])).toEqual([[null, 2]]);
    expect(semestersOf(l3)).toEqual([]);
    expect(semestersOf(subjects)).toEqual([1, 2]);
  });

  it("finds a file by id, older ones too, and nothing for an unknown id", () => {
    expect(findFile(subjects, "L1/Semestre1/Cours-ASD-en-C/old/a.pdf")?.subject.code).toBe("ASD1");
    expect(findFile(subjects, "L1/Semestre1/Algorithmique/Cours/Chapitre 1")).toBeNull();
    expect(findFile(subjects, undefined)).toBeNull();
  });
});

describe("autoCode", () => {
  it("makes a code for a subject that has none yet", () => {
    expect(autoCode("Bases de données")).toBe("BD");
    expect(autoCode("Réseaux")).toBe("RES");
    expect(autoCode("Programmation orientée objet")).toBe("POO");
  });
});

describe("the real index", () => {
  const years = ["L1", "L2", "L3"].map((year) => {
    const { files } = JSON.parse(readFileSync(`public/data/courses-${year}.json`, "utf8")) as { files: CourseFile[] };
    return { year, files, subjects: toSubjects(files) };
  });

  it.each(years)("$year: every subject has its own code and address", ({ subjects }) => {
    for (const s of subjects) expect(s.code, s.id).toBeTruthy();
    expect(new Set(subjects.map((s) => s.code)).size).toBe(subjects.length);
    expect(new Set(subjects.map((s) => s.slug)).size).toBe(subjects.length);
  });

  it.each(years)("$year: no file is lost", ({ files, subjects }) => {
    expect(subjects.reduce((n, s) => n + s.files.length + s.older.length, 0)).toBe(files.length);
  });

  // The weekly update changes the index, so no exact number here. Exact matching is tested in files.test.ts.
  it("matches corrections with their exercise", () => {
    const pairs = years.flatMap((y) => y.subjects.flatMap((s) => [...pairCorrections(s.files)]));
    expect(pairs.length).toBeGreaterThan(0);
  });
});
