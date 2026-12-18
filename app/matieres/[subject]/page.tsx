import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Suspense } from "react";
import { SubjectPage } from "@/components/courses/SubjectPage";
import { toSubjects } from "@/lib/courses/catalog";

/** Every subject of every year, read at build time. The browser still loads only the chosen year's list. */
export async function generateStaticParams() {
  const slugs = new Set<string>();
  for (const year of ["L1", "L2", "L3"]) {
    const text = await readFile(join(process.cwd(), "public/data", `courses-${year}.json`), "utf8");
    for (const { slug } of toSubjects(JSON.parse(text).files)) slugs.add(slug);
  }
  return [...slugs].map((subject) => ({ subject }));
}

export default function Page({ params }: PageProps<"/matieres/[subject]">) {
  return <Suspense>{params.then(({ subject }) => <SubjectPage slug={subject} />)}</Suspense>;
}
