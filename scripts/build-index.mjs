// Rebuilds public/data/courses-L1.json, L2 and L3 from the source repos. Run with: npm run build:index
// It stops if a year loses many files. To accept that: npm run build:index -- --accept-removals
// It only reads lists of files. It never opens a file, so nothing written inside one can end up here.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { buildEntries, changes, fetchTree, keepIds, losesTooMany, OWNER, REPOS, sameFiles } from "./course-index.mjs";

const folder = new URL("../public/data/", import.meta.url);
const acceptRemovals = process.argv.includes("--accept-removals");
const fileFor = (year) => new URL(`courses-${year}.json`, folder);

async function getJson(path) {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "course-index",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (response.ok) return response.json();
  const limited = response.headers.get("x-ratelimit-remaining") === "0";
  const hint = limited ? " GitHub's hourly limit is reached: wait, or set GITHUB_TOKEN in .env.local." : "";
  throw new Error(`GitHub answered ${response.status} for ${path}.${hint}`);
}

async function readPrevious(year) {
  try {
    return JSON.parse(await readFile(fileFor(year), "utf8")).files;
  } catch (error) {
    // A damaged index must not be taken for a missing one: the ids of moved files would be lost.
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

/** One file per line, so git shows exactly which ones changed. */
function toJson({ files, ...head }) {
  const lines = files.map((f) => `    ${JSON.stringify(f)}`).join(",\n");
  return `${JSON.stringify(head, null, 2).slice(0, -2)},\n  "files": [\n${lines}\n  ]\n}\n`;
}

async function buildYear(year) {
  const repo = REPOS[year];
  const { commit, tree } = await fetchTree(getJson, repo);
  const previous = await readPrevious(year);
  const files = keepIds(buildEntries(year, commit, tree), previous);
  if (files.length === 0) throw new Error(`${repo}: no PDF found, the layout may have changed`);
  if (!acceptRemovals && losesTooMany(files, previous)) {
    const { length } = changes(files, previous).removed;
    throw new Error(`${repo}: ${length} of ${previous.length} files are gone. If that is right, run again with --accept-removals.`);
  }
  return { year, previous, index: { year, repo: `${OWNER}/${repo}`, commit, files } };
}

function report({ year, previous, index }) {
  const counts = {};
  for (const f of index.files) {
    const key = f.archived ? "older versions" : f.type;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  const summary = Object.entries(counts).map(([type, n]) => `${type} ${n}`).join(", ");
  console.log(`${year}: ${index.files.length} files (${summary})`);

  const { added, removed, moved, replaced } = changes(index.files, previous);
  console.log(`  ${added.length} added, ${removed.length} removed, ${moved.length} moved, ${replaced.length} replaced`);
  if (previous.length === 0) return;
  for (const [sign, list] of [["+", added], ["-", removed], [">", moved], ["~", replaced]]) {
    for (const line of list) console.log(`  ${sign} ${line}`);
  }
}

try {
  // Everything is ready before the first write, so a failure leaves the old files alone.
  const years = await Promise.all(Object.keys(REPOS).map(buildYear));
  await mkdir(folder, { recursive: true });
  for (const built of years) {
    // A commit that touched no PDF would only change every link, so the old file stays.
    if (!sameFiles(built.index.files, built.previous)) await writeFile(fileFor(built.year), toJson(built.index));
    report(built);
  }
} catch (error) {
  console.error(`The index was not rebuilt. ${error.message}`);
  process.exitCode = 1;
}
