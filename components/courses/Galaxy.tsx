"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { bySemester, type Subject } from "@/lib/courses/catalog";
import { circle, countStudied } from "@/lib/courses/progress";
import { useCourses } from "@/lib/courses/useCourses";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { useStudied } from "@/lib/studied";
import { yearStore, type Year } from "@/lib/year";
import { CoursesStatus } from "./CoursesStatus";

/** Room for the names under the stars, in percent of the box. */
const RADIUS = 39;

export function GalaxyPage() {
  const year = yearStore.use();
  return year && <Galaxy year={year} />;
}

function Galaxy({ year }: { year: Year }) {
  const t = useT();
  const { status, subjects } = useCourses(year);
  const studied = useStudied();
  const groups = bySemester(subjects);

  return (
    <div className="@container mx-auto w-full max-w-7xl p-4 sm:px-6">
      <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{t.nav.galaxy}</h1>
      <p className="mt-1 mb-4 text-sm text-ink-muted">{t.galaxy.intro}</p>
      <CoursesStatus year={year} status={status} />
      <div className={`grid gap-x-4 gap-y-10 ${groups.length > 1 ? "@min-[54rem]:grid-cols-2" : ""}`}>
        {groups.map((group) => (
          <Stars
            key={group.semester ?? year}
            title={group.semester ? format(t.subjects.semester, { number: group.semester }) : t.year.options[year]}
            subjects={group.subjects}
            studied={studied}
          />
        ))}
      </div>
    </div>
  );
}

type StarsProps = { title: string; subjects: readonly Subject[]; studied: ReadonlySet<string> };

/** A circle where there is room (taller than wide when it is tight, so names do not touch), two staggered columns on phones. */
function Stars({ title, subjects, studied }: StarsProps) {
  const t = useT();
  const places = circle(subjects.length, RADIUS);
  const counts = subjects.map((s) => countStudied(s, studied));
  const all = { done: counts.reduce((n, c) => n + c.done, 0), total: counts.reduce((n, c) => n + c.total, 0) };

  return (
    <section aria-label={title} className="@container mx-auto w-full max-w-2xl">
      <div className="relative @min-[26rem]:aspect-[4/5] @min-[36rem]:aspect-square">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 hidden size-full @min-[26rem]:block"
        >
          <circle cx="50" cy="50" r={RADIUS} className="fill-none stroke-paper-line" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="mb-5 text-center @min-[26rem]:absolute @min-[26rem]:inset-x-0 @min-[26rem]:top-1/2 @min-[26rem]:mb-0 @min-[26rem]:-translate-y-1/2">
          <h2 className="font-serif text-xl font-semibold">{title}</h2>
          <p className="text-sm text-ink-muted">{format(t.subjects.studied, all)}</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 pb-10 @min-[26rem]:static @min-[26rem]:block @min-[26rem]:pb-0">
          {subjects.map((subject, i) => (
            <li
              key={subject.id}
              style={{ "--x": `${places[i].x}%`, "--y": `${places[i].y}%` } as CSSProperties}
              // In the circle, the star itself (4rem) is centered on its place and the name hangs below.
              className="even:translate-y-10 @min-[26rem]:absolute @min-[26rem]:top-(--y) @min-[26rem]:left-(--x) @min-[26rem]:w-[6.5rem] @min-[26rem]:-translate-x-1/2 @min-[26rem]:-translate-y-8 @min-[26rem]:even:-translate-y-8"
            >
              <Star subject={subject} {...counts[i]} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Star({ subject, done, total }: { subject: Subject; done: number; total: number }) {
  const t = useT();
  return (
    <Link href={`/matieres/${subject.slug}`} className="group flex flex-col items-center gap-1 text-center">
      <span aria-hidden="true" className="relative grid size-16 place-items-center">
        <svg viewBox="0 0 64 64" className="absolute inset-0 size-full -rotate-90">
          <circle
            cx="32"
            cy="32"
            r="28"
            strokeWidth="6"
            className="fill-paper stroke-node-off transition-colors duration-150 group-hover:fill-paper-line"
          />
          {done > 0 && (
            <circle
              data-progress
              cx="32"
              cy="32"
              r="28"
              strokeWidth="6"
              pathLength="100"
              strokeDasharray={`${(100 * done) / total} 100`}
              className="fill-none stroke-moss"
            />
          )}
        </svg>
        <span className="relative text-xs font-bold">{subject.code}</span>
      </span>
      <span className="bg-paper text-xs leading-tight font-medium group-hover:underline">{subject.name}</span>
      <span className="bg-paper text-xs text-ink-muted tabular-nums">{format(t.galaxy.count, { done, total })}</span>
    </Link>
  );
}
