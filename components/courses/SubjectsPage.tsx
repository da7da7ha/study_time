"use client";

import { bySemester } from "@/lib/courses/catalog";
import { useCourses } from "@/lib/courses/useCourses";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { useStudied } from "@/lib/studied";
import { yearStore, type Year } from "@/lib/year";
import { CoursesStatus } from "./CoursesStatus";
import { SubjectCard } from "./SubjectCard";

export function SubjectsPage() {
  const year = yearStore.use();
  return year && <Subjects year={year} />;
}

function Subjects({ year }: { year: Year }) {
  const t = useT();
  const { status, subjects } = useCourses(year);
  const studied = useStudied();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 p-4 sm:p-8">
      <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{t.nav.subjects}</h1>
      <CoursesStatus year={year} status={status} />
      {bySemester(subjects).map((group) => (
        <section key={group.semester ?? year} className="flex flex-col gap-3.5">
          <h2 className={group.semester ? "font-serif text-lg font-semibold" : "sr-only"}>
            {group.semester ? format(t.subjects.semester, { number: group.semester }) : t.year.options[year]}
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(15.5rem,100%),1fr))] gap-3.5">
            {group.subjects.map((subject) => (
              <SubjectCard key={subject.id} subject={subject} studied={studied} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
