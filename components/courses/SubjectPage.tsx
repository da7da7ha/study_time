"use client";

import Link from "next/link";
import { useCourses } from "@/lib/courses/useCourses";
import { countStudied } from "@/lib/courses/progress";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { useStudied } from "@/lib/studied";
import { yearStore, type Year } from "@/lib/year";
import { CoursesStatus } from "./CoursesStatus";
import { FileBrowser } from "./FileBrowser";
import { ProgressBar } from "./ProgressBar";

export function SubjectPage({ slug }: { slug: string }) {
  const year = yearStore.use();
  return year && <Details year={year} slug={slug} />;
}

function Details({ year, slug }: { year: Year; slug: string }) {
  const t = useT();
  const { status, subjects } = useCourses(year);
  const studied = useStudied();
  const subject = subjects.find((s) => s.slug === slug);
  const count = subject && countStudied(subject, studied);

  return (
    // The space at the end keeps the last line out of the floating button's way.
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-4 pb-24 sm:p-8 sm:pb-28">
      <Link href="/matieres" className="self-start py-1 text-sm text-ink-muted underline underline-offset-4 hover:text-ink">
        {t.subjects.all}
      </Link>
      <CoursesStatus year={year} status={status} />
      {status === "ready" && !subject && <h1 className="text-lg">{format(t.subjects.missing, { year })}</h1>}
      {subject && count && (
        <>
          <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <span aria-hidden="true" className="grid h-14 min-w-14 place-items-center rounded-xl bg-paper-line px-2 font-bold">
              {subject.code}
            </span>
            <div className="min-w-0 flex-1 basis-48">
              <h1 className="font-serif text-2xl leading-tight font-semibold sm:text-3xl">{subject.name}</h1>
              {subject.semester && (
                <p className="text-sm text-ink-muted">{format(t.subjects.semester, { number: subject.semester })}</p>
              )}
            </div>
            <div className="flex w-full flex-col gap-1.5 sm:w-48">
              <ProgressBar {...count} />
              <p className="text-sm text-ink-muted">{format(t.subjects.studied, count)}</p>
            </div>
          </header>
          {/* A new subject starts with an empty search. */}
          <FileBrowser key={subject.id} subject={subject} year={year} studied={studied} />
        </>
      )}
    </div>
  );
}
