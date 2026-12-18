# Course layout

How the files are organized in the three source repos by `aliknis`, and how we turn each file into an index entry.

Checked on 18 December 2026 with the GitHub tree API (one call per repo, no result was truncated). Only file names, sizes and hashes were read. No PDF was downloaded and no README was opened.

| Repo | Commit | Last commit | Files | PDFs | Total size | Largest PDF |
|---|---|---|---|---|---|---|
| ISIMM-L1-Info-Cours | `2104c75` | 29 April 2026 | 335 | 233 | 198 MB | 12.2 MB |
| ISIMM-L2-Info-Cours | `ed0c916` | 15 May 2026 | 433 | 230 | 257 MB | 8.0 MB |
| ISIMM-L3-Info-Cours | `ddd3d68` | 16 December 2026 | 309 | 235 | 284 MB | 8.2 MB |

## Folders

```
L1, L2:  Semestre1/<Subject>/<file>              courses, sometimes mixed with TDs
         Semestre1/<Subject>/<type folder>/...   TDs, TPs, exams, summaries
L3:      <Subject>/<file>                        no semester folder
         <Subject>/<type folder>/...
         <Subject>/2025/...                      last year's version
```

**L3 has no `Semestre1` or `Semestre2`.** Nothing in its paths says which semester a subject belongs to, so `semester` is `null` for L3.

## Subjects

The subject is the folder name, usually in English or French with underscores.

- **L1, semester 1 (7):** Algebre, Analyse, Cours-ASD-en-C, Logique_Formelle, Multimedia, Systeme_d'exploitation, Systems_Logique_&_Architecture_des_Ordinateurs
- **L1, semester 2 (8):** Algebre, Analyse, Cours-ASD-en-C, Database, English+French, Python, Reseaux, Systeme_d'exploitation
- **L2, semester 1 (10):** Business_Management, Conception, Database, Enterprise_System, Graph_&_Optimization, Java, Language_theory, Networking, Probability, System_Modeling
- **L2, semester 2 (10):** Ai, Business_Intelligence, Compilation, Computer_Law, DataWareHouse, Database, Digital_Business_Transformation, Indexation_Multimedia, TestLogiciel, WebDev
- **L3 (11):** BigData, Business_Process_Engineering, DevAppRep, DevMobile, ESA, English, Entrepreneurship, ML, SOA, Security, Virtualization_&_Cloud

The same name can appear in both semesters (Algebre, Analyse, Cours-ASD-en-C and Systeme_d'exploitation in L1, Database in L2). These are different subjects, so a subject is identified by year, semester and name together.

The short codes we build today also clash: Database and DataWareHouse both give `DAT`, DevAppRep and DevMobile both give `DEV`. Real data needs a small hand-written list of names and codes.

## Types

There is no "Cours" folder. Courses sit directly in the subject folder, next to some TDs and corrections. The type comes from the folder when there is one, and from the file name otherwise. The first matching rule wins.

| Type | Folder names | File names |
|---|---|---|
| Examen (DS and exams) | `DS+Examens`, `DS+Examen`, `DS+Exam`, `Examen`, `Examens`, `Exams`, `Examen-QCM-Resources` | start with `DS_`, `Examen_`, `Exam_`, `Exemen_` (typo in the repo) |
| Correction | none | the file is only a correction: `TD4_Correction`, `4-Correction`, `..._Corriger` |
| TP | `TP`, `TPs` | `TP...`, `Fascicule_TP`, `Fasc.-TP...`, `Lab...` |
| TD | `TD`, `TDs`, `TDs+Correction`, `Series` | `TD...`, `Serie<number>`, `Ex_...`, `Exercice...`, `QCM...`, `revision` |
| Résumé | `resume` | `Resume...` |
| Cours | none | everything else |

A file with both questions and answers (`Serie_2+Correction.pdf`) keeps its main type, here TD. A corrected exam stays an Examen.

These rules, tried on the real file names, with the exceptions listed below, give:

| Year | Cours | TD | TP | Correction | Examen | Résumé | Older versions | Total |
|---|---|---|---|---|---|---|---|---|
| L1 | 61 | 40 | 8 | 11 | 74 | 0 | 39 | 233 |
| L2 | 108 | 29 | 35 | 12 | 29 | 17 | 0 | 230 |
| L3 | 61 | 8 | 33 | 6 | 72 | 0 | 55 | 235 |

The L3 index has 234 files, because one personal document is left out (see Odd cases).

## Chapters

Chapter names follow no single pattern:

- `1-Matrices.pdf`, `01-Analyse_Combinatoire.pdf`: order number, then a real title
- `Chapter1.pdf`, `1-chapter1.pdf`, `chapitre 5 thread.pdf`: chapter number, with or without a title
- `1-Ch1ASD_LInfo23_24.pdf`: chapter, subject code, school year
- `2.1-Chapitre_2_HTML_1-62.pdf`, `1-chapter1_part1.pdf`: one chapter split over several files
- `02-Seance2.pdf`, `02-Blackboards.pdf`: one file per class, not per chapter

So one entry is one **file**, not one chapter. The first number is a teaching order, not a chapter number: in L1 semester 2, `1-Ch9ASD...` is chapter 9. Several files can share a number.

Title shown: the file name without its extension and order number, with underscores as spaces. `3-Equations_differentielles.pdf` becomes "Equations differentielles". Spelling is not corrected. Files are sorted by name with numbers in numeric order, so 10 comes after 9.

## Odd cases

**Older versions.** These folders hold an earlier year's course and repeat chapters of the current one. They are indexed with `archived: true`, so the site can keep them out of the progress counts.
- L1: `Cours-ASD-en-C/Cours-ASD-en-C-2023-2024` (in both semesters, same file names and sizes) and `Systeme_d'exploitation/Cours-2023`
- L3: `<Subject>/2025`

A year in a folder name is not always an older version. `Database/TD/2023` (L1), `Probability/TDs/2025_TDs+Correction` (L2) and `English+French/2024` (L1) are not repeated elsewhere under that subject, or only in part, so they stay current.

**Names the rules get wrong.** These need a short list of exceptions:
- `5-Serie_Numerique.pdf` and `6-Serie_Entier.pdf` (L1 Analyse) are courses about series, not exercise sheets
- `1-Class_Notes+TD1&TD2_Correction.pdf` (L1 Reseaux) is mostly a course
- `TP3_Compte_Rendu.pdf` and similar (L2) are lab reports, so TP and not Correction

**Years in exam folders** mean the end of the school year: `DS+Examens/2024` holds `..._23_24.pdf`. One file disagrees: `2025/Examen_SE_23_24.pdf` (L1).

**Characters.** Paths contain spaces, accents, `'`, `&`, `+`, `(` and `)`, so every link must be URL-encoded. There is a `QCM.PDF` in capitals, a `.pdf.pdf`, a `.pptx.pdf`, and one name with a space before `.pdf`.

**Exact copies.** One PDF appears twice in L2 and five do in L3 (same hash, two paths). In L2, the TP1 and TP2 files of Business_Intelligence are identical, which looks like a mistake in the repo.

**Files that are not PDFs.** Source code, images, archives, data files and notebooks are parts of TPs. All 10 `.docx` files have a PDF with the same name. Only PDFs are indexed for now.

**Markdown notes.** Besides the READMEs there are 10 `.md` notes. They are not indexed, but the chatbot may read them later. Their contents have not been looked at yet, so check them before using them.
- L1, in `Semestre1/Systeme_d'exploitation/MySummary`:
  - `1-BasicLinuxCommands.md`
  - `2-CompleteLinuxCommands.md`
  - `3-LinuxShellScriping.md`
  - `4-CompleteLinuxShellScripting.md`
- L1, the same four in French, in `Semestre1/Systeme_d'exploitation/MySummary/FrenchVersion`:
  - `1-CommandesBaseLinux.md`
  - `2-CommandesCompleteLinux.md`
  - `3-ScriptsShellLinux.md`
  - `4-ScriptsShellCompletsLinux.md`
- L2: `Semestre2/Indexation_Multimedia/7-Video_reverted_index.md`
- L3: `DevMobile/TPs/5-RevisionMobile_answers.md`

**A personal document.** `ESA/2025/Rapport_PFE_*.pdf` (L3) looks like a student's final project report, not course material. It is left out of the index.

## README files

There are four: one at the root of each repo, and `ML/TPs/TP1/README.md` in L3. The script must skip `README.md` in any folder and any letter case. It only reads file lists, never file contents, so the Classroom codes in the L3 README cannot reach this project.

## Stable ids

**The year, then the exact path in the repo.**

```
L1/Semestre2/Algebre/1-Matrices.pdf
L2/Semestre1/Networking/resume/seance_01.pdf
L3/ML/TPs/TP1/Lab01_Student_Handout.pdf
```

- Unique: checked on all 698 PDFs.
- Never depends on our own rules. The sample data has the type inside the id (`.../Cours/Chapitre 1`). With real files the type is our guess, so fixing a wrong guess would change the id and lose the student's progress. The type becomes a separate field instead.
- If the author replaces a file under the same name, the id and the progress stay.
- If the author moves or renames a file without changing it, its hash is the same. The script compares with the previous index and keeps the old id, so the files in `public/data` must stay in git.
- If a new file later takes the old place of a moved one, it gets the same id plus `#` and the start of its hash, so two files never share an id.
- If a file is renamed **and** changed, it gets a new id and its progress is lost.

Known limit: if the author moves `Chapter1.pdf` to an older-version folder and puts a new `Chapter1.pdf` in its place between two runs of the script, the new file keeps the id and counts as already studied.

## Opening the PDFs

Response headers checked on the largest PDF of each repo, without downloading it:

| Link | Result |
|---|---|
| jsDelivr | Served as `application/pdf`, so a browser can show it. Works for all three. |
| GitHub raw | Served as a generic file, so a browser is likely to download it. |
| GitHub page | A normal web page with a viewer. Cannot be embedded, opens in a new tab. |

The index links to jsDelivr and names the exact commit, so a link keeps working if the author later moves the file. The GitHub page is the fallback, built from the `repo`, `commit` and `path` in the index.
