import { describe, expect, it, vi } from "vitest";
import { buildEntries, changes, fetchTree, isArchived, isIndexed, keepIds, linkTo, losesTooMany, sameFiles, titleOf, typeOf } from "./course-index.mjs";

const file = (path, sha = `sha of ${path}`, size = 1000) => ({ path, type: "blob", sha, size });
const build = (year, paths) => buildEntries(year, "c0mm1t", paths.map((p) => (typeof p === "string" ? file(p) : p)));
const ids = (entries) => entries.map((e) => e.id);

describe("isIndexed", () => {
  it.each(["README.md", "ML/TPs/TP1/README.md", "ML/readme.MD", "ML/README.pdf"])("skips the README %s", (path) => {
    expect(isIndexed("L3", path)).toBe(false);
  });

  it("keeps PDFs only, whatever the letter case", () => {
    expect(isIndexed("L2", "Semestre2/TestLogiciel/Examen-QCM-Resources/QCM.PDF")).toBe(true);
    expect(isIndexed("L2", "Semestre1/Networking/resume/seance_01.docx")).toBe(false);
    expect(isIndexed("L3", "DevMobile/TPs/5-RevisionMobile_answers.md")).toBe(false);
    expect(isIndexed("L3", "SOA/.keep")).toBe(false);
  });

  it("leaves out the student's final project report", () => {
    expect(isIndexed("L3", "ESA/2025/Rapport_PFE_Someone.pdf")).toBe(false);
    expect(isIndexed("L3", "ESA/2025/3-Chapter3-Common_Architectural_Models.pdf")).toBe(true);
  });
});

describe("typeOf", () => {
  it.each([
    ["L1", "Semestre2/Algebre/1-Matrices.pdf", "Cours"],
    ["L1", "Semestre1/Algebre/Series/Serie_2+Correction.pdf", "TD"],
    ["L1", "Semestre1/Systeme_d'exploitation/TD-Shell.pdf", "TD"],
    ["L1", "Semestre1/Systeme_d'exploitation/Fascicule_TP.pdf", "TP"],
    ["L1", "Semestre1/Systems_Logique_&_Architecture_des_Ordinateurs/Fasc.-TP-Système-logique-L-INF-S1-22-23-c06.pdf", "TP"],
    ["L1", "Semestre2/Python/DS+Examens/2024/Examen_Python_23_24_Correction.pdf", "Examen"],
    ["L1", "Semestre2/Systeme_d'exploitation/4-Ex_Ordonnance+revision_avant_DS.pdf", "TD"],
    ["L1", "Semestre2/Analyse/Series/4.3-exercices_corriges_series_numeriques.pdf", "Correction"],
    ["L1", "Semestre2/Analyse/5-Serie_Numerique.pdf", "Cours"],
    ["L1", "Semestre2/Analyse/6-Serie_Entier.pdf", "Cours"],
    ["L1", "Semestre2/Reseaux/1-Class_Notes+TD1&TD2_Correction.pdf", "Cours"],
    ["L2", "Semestre1/Enterprise_System/DS+Examen/2026/Exemen_ERP.pdf", "Examen"],
    ["L2", "Semestre2/TestLogiciel/Examen-QCM-Resources/QCM.PDF", "Examen"],
    ["L2", "Semestre1/Database/4-Correction.pdf", "Correction"],
    ["L2", "Semestre1/Database/3-Exercice(corrigé).pdf", "TD"],
    ["L2", "Semestre2/Ai/4-Serie_avec_correc_Espace_Etats.pdf", "TD"],
    ["L2", "Semestre2/Indexation_Multimedia/TDs+Correction/1-TD1.pdf", "TD"],
    ["L2", "Semestre2/Indexation_Multimedia/TDs+Correction/1-TD1_Correction.pdf", "Correction"],
    ["L2", "Semestre2/Business_Intelligence/TPs/TP3/TP3_Compte_Rendu.pdf", "TP"],
    ["L2", "Semestre1/Networking/resume/seance_01.pdf", "Résumé"],
    ["L3", "ML/2-ML_Lab01.pdf", "TP"],
    ["L3", "ML/TPs/TP2_correction_Titanic/TP2_Titanic_Corriger.pdf", "Correction"],
    ["L3", "English/DS_2024.pdf", "Examen"],
    ["L3", "Virtualization_&_Cloud/5-TD1_Cloud_Computing.pdf", "TD"],
  ])("%s %s is %s", (year, path, type) => {
    expect(typeOf(year, path)).toBe(type);
  });
});

describe("isArchived", () => {
  it.each([
    ["L3", "SOA/2025/TPs/TP3.pdf", true],
    ["L3", "SOA/TPs/TP3/TP3.pdf", false],
    ["L1", "Semestre1/Cours-ASD-en-C/Cours-ASD-en-C-2023-2024/01-Ch1ASD_LInfo23_24.pdf", true],
    ["L1", "Semestre1/Cours-ASD-en-C/1-Ch1ASD_LInfo23_24.pdf", false],
    ["L1", "Semestre2/Systeme_d'exploitation/Cours-2023/TD1.pdf", true],
    ["L1", "Semestre2/Database/TD/2023/TD3+Correction.pdf", false],
    ["L1", "Semestre1/Algebre/DS+Examens/2024/DS_Algebre_23_24.pdf", false],
    ["L1", "Semestre2/English+French/2024/DS_English_S2_23_24.pdf", false],
    ["L2", "Semestre1/Probability/TDs/2025_TDs+Correction/1-Serie1+Correction.pdf", false],
  ])("%s %s: %s", (year, path, archived) => {
    expect(isArchived(year, path)).toBe(archived);
  });
});

describe("titleOf", () => {
  it.each([
    ["3-Equations_differentielles.pdf", "Equations differentielles"],
    ["2.1-Chapitre_2_HTML_1-62.pdf", "Chapitre 2 HTML 1-62"],
    ["Chapter1.pdf", "Chapter1"],
    ["QCM.PDF", "QCM"],
    ["1-Serie1+Correction+Primitives_Usuelles.pdf.pdf", "Serie1+Correction+Primitives Usuelles"],
    ["4-ML_Ch03_LinearRegression_S1_FR.pptx.pdf", "ML Ch03 LinearRegression S1 FR"],
    ["2-Serie2_Ex6_Correction .pdf", "Serie2 Ex6 Correction"],
  ])("%s becomes %s", (name, title) => {
    expect(titleOf(`Semestre2/Analyse/${name}`)).toBe(title);
  });
});

describe("buildEntries", () => {
  it("reads year, semester and subject from the path", () => {
    expect(build("L1", [file("Semestre2/Algebre/1-Matrices.pdf", "abc", 42)])).toEqual([
      {
        id: "L1/Semestre2/Algebre/1-Matrices.pdf",
        year: "L1",
        semester: 2,
        subject: "Algebre",
        type: "Cours",
        title: "Matrices",
        path: "Semestre2/Algebre/1-Matrices.pdf",
        size: 42,
        sha: "abc",
        archived: false,
        link: "https://cdn.jsdelivr.net/gh/aliknis/ISIMM-L1-Info-Cours@c0mm1t/Semestre2/Algebre/1-Matrices.pdf",
      },
    ]);
  });

  it("has no semester for L3", () => {
    expect(build("L3", ["ML/TPs/TP1/Lab01_Student_Handout.pdf"])[0]).toMatchObject({ semester: null, subject: "ML", type: "TP" });
  });

  it("puts chapter 10 after chapter 9 and ignores folders, READMEs and files outside a subject", () => {
    const tree = [
      { path: "ML", type: "tree", sha: "t" },
      ...["ML/10-b.pdf", "ML/9-a.pdf", "README.md", "ML/README.md", "loose.pdf"].map((p) => file(p)),
    ];
    expect(ids(buildEntries("L3", "c", tree))).toEqual(["L3/ML/9-a.pdf", "L3/ML/10-b.pdf"]);
  });
});

describe("linkTo", () => {
  it("encodes special characters but keeps the slashes", () => {
    expect(linkTo("L1", "c", "Semestre2/English+French/a & b (1) é#?.pdf")).toBe(
      "https://cdn.jsdelivr.net/gh/aliknis/ISIMM-L1-Info-Cours@c/Semestre2/English%2BFrench/a%20%26%20b%20(1)%20%C3%A9%23%3F.pdf",
    );
  });
});

describe("keepIds", () => {
  const before = build("L3", [file("SOA/Chapter1.pdf", "one"), file("SOA/Chapter2.pdf", "two")]);

  it("changes nothing the first time", () => {
    expect(keepIds(before, [])).toEqual(before);
  });

  it("keeps the id of a file that moved unchanged", () => {
    const after = build("L3", [file("SOA/2026/Chapter1.pdf", "one"), file("SOA/Chapter2.pdf", "two")]);
    expect(keepIds(after, before).find((e) => e.sha === "one")).toMatchObject({ id: "L3/SOA/Chapter1.pdf", path: "SOA/2026/Chapter1.pdf" });
  });

  it("keeps the id of a file replaced under the same name", () => {
    expect(ids(keepIds(build("L3", [file("SOA/Chapter1.pdf", "new")]), before))).toEqual(["L3/SOA/Chapter1.pdf"]);
  });

  it("gives a copy its own id", () => {
    const after = build("L3", [file("SOA/Chapter1.pdf", "one"), file("SOA/Copy.pdf", "one")]);
    expect(ids(keepIds(after, before))).toEqual(["L3/SOA/Chapter1.pdf", "L3/SOA/Copy.pdf"]);
  });

  it("does not guess when two identical files moved", () => {
    const twins = build("L3", [file("SOA/a.pdf", "same"), file("SOA/b.pdf", "same")]);
    const after = build("L3", [file("SOA/c.pdf", "same"), file("SOA/d.pdf", "same")]);
    expect(ids(keepIds(after, twins))).toEqual(["L3/SOA/c.pdf", "L3/SOA/d.pdf"]);
  });

  it("never gives two files the same id when a new file takes the old place of a moved one", () => {
    const moved = keepIds(build("L3", [file("SOA/2026/Chapter1.pdf", "one")]), before);
    const tree = [file("SOA/2026/Chapter1.pdf", "one"), file("SOA/Chapter1.pdf", "abcdef1234")];
    const later = keepIds(build("L3", tree), moved);
    expect(Object.fromEntries(later.map((e) => [e.path, e.id]))).toEqual({
      "SOA/2026/Chapter1.pdf": "L3/SOA/Chapter1.pdf",
      "SOA/Chapter1.pdf": "L3/SOA/Chapter1.pdf#abcdef1",
    });
    expect(keepIds(build("L3", tree), later)).toEqual(later);
  });
});

describe("changes", () => {
  it("counts added, removed and moved files", () => {
    const before = build("L3", [file("SOA/a.pdf", "a"), file("SOA/b.pdf", "b")]);
    const after = keepIds(build("L3", [file("SOA/2026/a.pdf", "a"), file("SOA/c.pdf", "c")]), before);
    expect(changes(after, before)).toEqual({ added: ["SOA/c.pdf"], removed: ["SOA/b.pdf"], moved: ["SOA/a.pdf -> SOA/2026/a.pdf"], replaced: [] });
  });

  it("lists a file whose content changed under the same name", () => {
    const before = build("L3", [file("SOA/a.pdf", "a"), file("SOA/b.pdf", "b")]);
    const after = keepIds(build("L3", [file("SOA/a.pdf", "new"), file("SOA/b.pdf", "b")]), before);
    expect(changes(after, before)).toEqual({ added: [], removed: [], moved: [], replaced: ["SOA/a.pdf"] });
  });
});

describe("sameFiles", () => {
  const tree = [file("SOA/a.pdf", "a"), file("SOA/b.pdf", "b")];
  const before = buildEntries("L3", "old", tree);

  it("ignores a new commit that touched no PDF", () => {
    expect(sameFiles(buildEntries("L3", "new", tree), before)).toBe(true);
  });

  it("sees a file added, removed or replaced, and an entry whose type changed", () => {
    expect(sameFiles(buildEntries("L3", "new", [...tree, file("SOA/c.pdf")]), before)).toBe(false);
    expect(sameFiles(buildEntries("L3", "new", tree.slice(1)), before)).toBe(false);
    expect(sameFiles(buildEntries("L3", "new", [file("SOA/a.pdf", "new"), tree[1]]), before)).toBe(false);
    expect(sameFiles([{ ...before[0], type: "TD" }, before[1]], before)).toBe(false);
  });
});

describe("losesTooMany", () => {
  const before = build("L3", Array.from({ length: 10 }, (_, i) => `SOA/${i}.pdf`));

  it("accepts up to 20% of the files gone, and a first run", () => {
    expect(losesTooMany(before.slice(2), before)).toBe(false);
    expect(losesTooMany(before, [])).toBe(false);
  });

  it("refuses more, even when as many new files arrive", () => {
    expect(losesTooMany(before.slice(3), before)).toBe(true);
    expect(losesTooMany([...before.slice(3), ...build("L3", ["ML/a.pdf", "ML/b.pdf", "ML/c.pdf"])], before)).toBe(true);
  });
});

describe("fetchTree", () => {
  it("uses one call when the list is complete", async () => {
    const getJson = vi.fn(async () => ({ sha: "c", truncated: false, tree: [file("ML/a.pdf")] }));
    expect(await fetchTree(getJson, "repo")).toEqual({ commit: "c", tree: [file("ML/a.pdf")] });
    expect(getJson.mock.calls).toEqual([["/repos/aliknis/repo/git/trees/main?recursive=1"]]);
  });

  it("goes folder by folder when the list is cut short", async () => {
    const answers = {
      "main?recursive=1": { sha: "c", truncated: true, tree: [] },
      main: { sha: "c", truncated: false, tree: [file("x.pdf"), { path: "ML", type: "tree", sha: "ml" }] },
      "ml?recursive=1": { sha: "ml", truncated: false, tree: [file("TPs/a.pdf")] },
    };
    const getJson = async (url) => answers[url.split("/trees/")[1]];
    const { commit, tree } = await fetchTree(getJson, "repo");
    expect(commit).toBe("c");
    expect(tree.map((t) => t.path)).toEqual(["x.pdf", "ML", "ML/TPs/a.pdf"]);
  });

  it("stops when even one folder's own list is cut short", async () => {
    await expect(fetchTree(async () => ({ sha: "c", truncated: true, tree: [] }), "repo")).rejects.toThrow(/truncated/);
  });
});
