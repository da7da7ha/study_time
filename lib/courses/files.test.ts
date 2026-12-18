import { describe, expect, it } from "vitest";
import type { CourseFile, FileType } from "./catalog";
import { formatSize, groupFiles, pairCorrections, typesIn } from "./files";

const file = (type: FileType, title: string): CourseFile => ({
  id: title, semester: 1, subject: "S", type, title, size: 1, archived: false, link: "",
});
const all = { query: "", types: new Set<FileType>() };
/** "TD: TD1 > TD1 Correction" for each group. */
const show = (groups: ReturnType<typeof groupFiles>) =>
  groups.map((g) => `${g.type}: ${g.rows.map((r) => [r.file, ...r.corrections].map((f) => f.title).join(" > ")).join(", ")}`);

const pairs = (files: CourseFile[]) =>
  Object.fromEntries([...pairCorrections(files)].map(([correction, exercise]) => [correction.title, exercise.title]));

describe("pairCorrections", () => {
  it("matches the same kind and number, whatever the zeros and spaces", () => {
    expect(
      pairs([
        file("TD", "TD1"), file("TD", "TD2"), file("TP", "TP04(PLSQL)"), file("TD", "Serie 1 Matrices"), file("TD", "Serie12"),
        file("Correction", "TD2 Correction de prof"), file("Correction", "TP4-Correction"), file("Correction", "Serie1 Correction Ex5+Ex6"),
      ]),
    ).toEqual({ "TD2 Correction de prof": "TD2", "TP4-Correction": "TP04(PLSQL)", "Serie1 Correction Ex5+Ex6": "Serie 1 Matrices" });
  });

  it("understands files covering several exercises", () => {
    expect(pairs([file("TD", "TD3 TD4"), file("Correction", "TD4 Correction")])).toEqual({ "TD4 Correction": "TD3 TD4" });
    expect(pairs([file("TD", "TD6"), file("TD", "TD5"), file("Correction", "TD5+6 Correction")])).toEqual({ "TD5+6 Correction": "TD5" });
  });

  it("does not guess", () => {
    expect(
      pairs([file("TD", "TD1"), file("Cours", "TD9 Cours"), file("Correction", "Correction"), file("Correction", "TP1 Correction"), file("Correction", "TDs V2 Correction"), file("Correction", "TD9 Correction")]),
    ).toEqual({});
  });
});

describe("groupFiles", () => {
  const files = [
    file("Examen", "DS 2025"), file("Correction", "Correction"), file("TD", "TD1"), file("TD", "TD2 Équations"),
    file("Correction", "TD2 Correction"), file("Cours", "Chapitre 1 Équations"), file("Résumé", "Resume"),
  ];

  it("follows the fixed order and puts a correction under its exercise", () => {
    expect(show(groupFiles(files, all))).toEqual([
      "Cours: Chapitre 1 Équations", "TD: TD1, TD2 Équations > TD2 Correction", "Correction: Correction", "Examen: DS 2025", "Résumé: Resume",
    ]);
  });

  it("searches every word, ignoring accents and capitals", () => {
    expect(show(groupFiles(files, { ...all, query: " EQUATIONS chap " }))).toEqual(["Cours: Chapitre 1 Équations"]);
    expect(groupFiles(files, { ...all, query: "zzz" })).toEqual([]);
  });

  it("keeps a correction with its exercise when only the exercise matches", () => {
    expect(show(groupFiles(files, { query: "equations", types: new Set(["TD"]) }))).toEqual(["TD: TD2 Équations > TD2 Correction"]);
  });

  it("filters by one or several types; a correction alone goes to its own group", () => {
    expect(show(groupFiles(files, { ...all, types: new Set(["Examen", "Résumé"]) }))).toEqual(["Examen: DS 2025", "Résumé: Resume"]);
    expect(show(groupFiles(files, { ...all, types: new Set(["Correction"]) }))).toEqual(["Correction: Correction, TD2 Correction"]);
  });

  it("lists only the types present", () => {
    expect(typesIn([file("TP", "a"), file("Cours", "b"), file("TP", "c")])).toEqual(["Cours", "TP"]);
  });
});

describe("formatSize", () => {
  it("uses the units of the language", () => {
    expect(formatSize(1_845_333, "fr").replace(/\s/g, " ")).toBe("1,8 Mo");
    expect(formatSize(1_845_333, "en")).toBe("1.8 MB");
    expect(formatSize(84_200, "en")).toBe("84 kB");
    expect(formatSize(200, "en")).toBe("1 kB");
  });
});
