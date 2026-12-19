// The rules that turn the source repos' file lists into index entries. See docs/course-layout.md.

export const OWNER = "aliknis";
export const REPOS = { L1: "ISIMM-L1-Info-Cours", L2: "ISIMM-L2-Info-Cours", L3: "ISIMM-L3-Info-Cours" };

/** Files whose name misleads the type rules. */
const TYPE_EXCEPTIONS = {
  "L1/Semestre2/Analyse/5-Serie_Numerique.pdf": "Cours",
  "L1/Semestre2/Analyse/6-Serie_Entier.pdf": "Cours",
  "L1/Semestre2/Reseaux/1-Class_Notes+TD1&TD2_Correction.pdf": "Cours",
};

/** Subjects where a year folder holds the only version, not an older one. */
const YEAR_FOLDER_IS_CURRENT = new Set(["L1/Semestre2/English+French"]);

/** Not course material: a student's personal report. */
const LEFT_OUT = [/^L3\/ESA\/2025\/Rapport_PFE_/];

const natural = new Intl.Collator("fr", { numeric: true });

/** Same order on every run: numbers by value, and a plain comparison when the collator sees no difference. */
function byPath(a, b) {
  return natural.compare(a.path, b.path) || (a.path < b.path ? -1 : 1);
}

/** Semestre1/Algebre/Series/x.pdf gives semester 1, subject Algebre, folders [Series]. L3 has no semester folder. */
function split(path) {
  const parts = path.split("/");
  const semester = /^Semestre(\d)$/.exec(parts[0]);
  if (semester) parts.shift();
  const name = parts.pop();
  const [subject, ...folders] = parts;
  return { semester: semester ? Number(semester[1]) : null, subject, folders, name };
}

/** The name without its extensions ("a.pptx.pdf") and its order number ("2.1-"). */
function baseName(name) {
  return name.replace(/(\s*\.(pdf|pptx|docx))+$/i, "").replace(/^\d+(\.\d+)?-/, "").trim();
}

/** PDFs only. READMEs are refused by name in every folder: one of them holds private class codes. */
export function isIndexed(year, path) {
  const name = path.split("/").at(-1);
  if (/^readme\b/i.test(name)) return false;
  return /\.pdf$/i.test(name) && !LEFT_OUT.some((rule) => rule.test(`${year}/${path}`));
}

/** First match wins: exams, files that are only a correction, TP, TD, summaries, and courses for the rest. */
export function typeOf(year, path) {
  const exception = TYPE_EXCEPTIONS[`${year}/${path}`];
  if (exception) return exception;

  const { folders, name } = split(path);
  const base = baseName(name);
  const inFolder = (rule) => folders.some((folder) => rule.test(folder));

  if (inFolder(/^(DS\+)?Exam/) || /^(DS|Exam|Examen|Exemen)_/.test(base)) return "Examen";
  // "Serie2+Correction" and "Exercice(corrigé)" hold the questions too, so they keep their own type.
  const onlyCorrection = /correct|corrig|Corr\d|Key_Answers/i.test(base) && !/\+corr|avec_corr|\(corr/i.test(base);
  if (onlyCorrection) return "Correction";
  if (inFolder(/^TPs?$/) || /^(TP|Fasc|Suite_TP)|Lab\d/.test(base)) return "TP";
  if (inFolder(/^(TDs?(\+Correction)?|Series)$/) || /^(TD|Serie|Ex_|Exercice|QCM|revision)/i.test(base)) return "TD";
  if (inFolder(/^resume$/i) || /^resume/i.test(base)) return "Résumé";
  return "Cours";
}

/** An earlier year's course, kept by the author in a folder such as "2025" or "Cours-2023" inside the subject. */
export function isArchived(year, path) {
  const { semester, subject, folders } = split(path);
  const subjectPath = [year, semester && `Semestre${semester}`, subject].filter(Boolean).join("/");
  return folders.length > 0 && /^(20\d\d$|Cours-)/.test(folders[0]) && !YEAR_FOLDER_IS_CURRENT.has(subjectPath);
}

export function titleOf(path) {
  return baseName(split(path).name).replace(/[_\s]+/g, " ").trim();
}

/** The link names the commit, so it still works if the author moves the file later. */
export function linkTo(year, commit, path) {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `https://cdn.jsdelivr.net/gh/${OWNER}/${REPOS[year]}@${commit}/${encoded}`;
}

export function buildEntries(year, commit, tree) {
  return tree
    .filter((item) => item.type === "blob" && isIndexed(year, item.path) && split(item.path).subject)
    .map(({ path, size, sha }) => {
      const { semester, subject } = split(path);
      return {
        id: `${year}/${path}`,
        year,
        semester,
        subject,
        type: typeOf(year, path),
        title: titleOf(path),
        path,
        size,
        sha,
        archived: isArchived(year, path),
        link: linkTo(year, commit, path),
      };
    })
    .sort(byPath);
}

/** Ids are what saved progress points to, so a file keeps its id even when the author moves it. */
export function keepIds(entries, previous) {
  const oldByPath = new Map(previous.map((e) => [e.path, e]));
  const paths = new Set(entries.map((e) => e.path));
  const gone = previous.filter((e) => !paths.has(e.path));
  const fresh = entries.filter((e) => !oldByPath.has(e.path));

  const known = new Map();
  for (const entry of entries) {
    const old = oldByPath.get(entry.path);
    if (old) known.set(entry, old.id);
  }
  for (const entry of fresh) {
    const from = gone.filter((e) => e.sha === entry.sha);
    const to = fresh.filter((e) => e.sha === entry.sha);
    if (from.length === 1 && to.length === 1) known.set(entry, from[0].id);
  }

  const taken = new Set(known.values());
  return entries.map((entry) => {
    const id = known.get(entry) ?? (taken.has(entry.id) ? `${entry.id}#${entry.sha.slice(0, 7)}` : entry.id);
    return { ...entry, id };
  });
}

export function changes(entries, previous) {
  const oldById = new Map(previous.map((e) => [e.id, e]));
  const newIds = new Set(entries.map((e) => e.id));
  return {
    added: entries.filter((e) => !oldById.has(e.id)).map((e) => e.path),
    removed: previous.filter((e) => !newIds.has(e.id)).map((e) => e.path),
    moved: entries
      .filter((e) => oldById.has(e.id) && oldById.get(e.id).path !== e.path)
      .map((e) => `${oldById.get(e.id).path} -> ${e.path}`),
    replaced: entries
      .filter((e) => oldById.get(e.id)?.path === e.path && oldById.get(e.id).sha !== e.sha)
      .map((e) => e.path),
  };
}

/** True when only the commit differs. Links name the commit, so they are not compared. */
export function sameFiles(entries, previous) {
  const key = (list) => JSON.stringify(list.map((e) => ({ ...e, link: "" })));
  return key(entries) === key(previous);
}

/** More than 20% of the known files gone: the author probably reorganised the repo, so a person should look first. */
export function losesTooMany(entries, previous) {
  return changes(entries, previous).removed.length > previous.length * 0.2;
}

/** Lists a repo in one call, or folder by folder if GitHub cuts the list short. `getJson` takes an API path. */
export async function fetchTree(getJson, repo, ref = "main") {
  const url = `/repos/${OWNER}/${repo}/git/trees/${ref}`;
  const full = await getJson(`${url}?recursive=1`);
  if (!full.truncated) return { commit: full.sha, tree: full.tree };

  const top = await getJson(url);
  if (top.truncated) throw new Error(`${repo}: the list of ${ref} is truncated even without its subfolders`);
  const tree = [];
  for (const item of top.tree) {
    tree.push(item);
    if (item.type !== "tree") continue;
    const inside = await fetchTree(getJson, repo, item.sha);
    tree.push(...inside.tree.map((child) => ({ ...child, path: `${item.path}/${child.path}` })));
  }
  return { commit: top.sha, tree };
}
