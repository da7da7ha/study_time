import { describe, expect, it } from "vitest";
import type { CourseFile } from "./catalog";
import { fileLinks } from "./fileLinks";

const links = (...titles: string[]) => {
  const files = titles.map((title) => ({ title, type: /^(DS|Exam)/.test(title) ? "Examen" : "Cours" }) as CourseFile);
  return fileLinks(files).map(([a, b]) => [titles[a], titles[b]].sort().join(" ~ ")).sort();
};

describe("fileLinks", () => {
  it("chains chapters in order, whatever they are called", () => {
    expect(links("Chapter10", "Ch1ASD LInfo23 24", "chapitre-2-gestion", "Séance 03")).toEqual([
      "Ch1ASD LInfo23 24 ~ chapitre-2-gestion",
      "Chapter10 ~ Séance 03",
      "Séance 03 ~ chapitre-2-gestion",
    ]);
  });

  it("joins a chapter, its exercises and its lab, and a correction to its own exercise", () => {
    expect(links("Chapter2", "TD2", "TD2 Correction", "Lab02")).toEqual(["Chapter2 ~ TD2", "Lab02 ~ TD2", "TD2 ~ TD2 Correction"]);
  });

  it("joins exams by year, then year to year", () => {
    expect(links("DS 2025", "Examen 2024", "DS 2024", "Examen Algebre 25 26")).toEqual([
      "DS 2024 ~ Examen 2024",
      "DS 2025 ~ Examen 2024",
      "DS 2025 ~ Examen Algebre 25 26",
    ]);
  });

  it("leaves unclear names alone", () => {
    expect(links("Blackboards", "Matrices", "DS proba", "Installation 2027", "Chapter1")).toEqual([]);
  });
});
