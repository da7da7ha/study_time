"use client";

import { findChapter, sampleCourses } from "@/data/sample-courses";
import { useT } from "@/lib/i18n/useLocale";
import { studyStore } from "@/lib/study";
import type { Year } from "@/lib/year";

const selectClass =
  "min-h-11 w-full cursor-pointer rounded-lg border border-paper-line bg-paper px-3 text-ink hover:border-ink-muted disabled:cursor-not-allowed disabled:text-ink-muted";

export function StudyPicker({ year }: { year: Year }) {
  const t = useT();
  const choice = studyStore.use();
  const subjects = sampleCourses[year];
  const found = findChapter(year, choice[year]);
  const subject = found?.subject ?? null;

  const pick = (chapterId: string | undefined) => {
    const next = { ...studyStore.get() };
    if (chapterId) next[year] = chapterId;
    else delete next[year];
    studyStore.set(next);
  };

  return (
    <fieldset className="flex w-full max-w-md flex-col gap-3">
      <legend className="mb-3 font-serif text-lg font-semibold">{t.study.heading}</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm text-ink-muted">
          {t.study.subject}
          <select
            className={selectClass}
            value={subject?.id ?? ""}
            onChange={(e) => pick(subjects.find((s) => s.id === e.target.value)?.chapters[0]?.id)}
          >
            <option value="">{t.study.none}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-ink-muted">
          {t.study.chapter}
          <select
            className={selectClass}
            value={found?.chapter.id ?? ""}
            disabled={!subject}
            onChange={(e) => pick(e.target.value)}
          >
            {!subject && <option value="">{t.study.none}</option>}
            {subject?.chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-sm text-ink-muted">{t.study.sampleNote}</p>
    </fieldset>
  );
}
