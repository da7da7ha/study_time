"use client";

import { sampleCourses } from "@/data/sample-courses";
import { studiedIds } from "@/lib/courses/progress";
import { useT } from "@/lib/i18n/useLocale";
import { sessionsStore } from "@/lib/sessions";
import { yearStore } from "@/lib/year";
import { SubjectCard } from "./SubjectCard";

export function SubjectsPage() {
  const t = useT();
  const year = yearStore.use();
  const studied = studiedIds(sessionsStore.use());
  if (!year) return null;

  return (
    <div className="mx-auto w-full max-w-5xl p-4 sm:p-8">
      <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{t.nav.subjects}</h1>
      <p className="mt-1 mb-6 text-sm text-ink-muted">{t.study.sampleNote}</p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(15.5rem,100%),1fr))] gap-3.5">
        {sampleCourses[year].map((subject) => (
          <SubjectCard key={subject.id} subject={subject} year={year} studied={studied} />
        ))}
      </ul>
    </div>
  );
}
