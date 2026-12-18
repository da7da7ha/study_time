"use client";

import { CoursesStatus } from "@/components/courses/CoursesStatus";
import { bySemester, fileTypes, findFile, type CourseFile } from "@/lib/courses/catalog";
import { useCourses } from "@/lib/courses/useCourses";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { pickChapter, studyStore } from "@/lib/study";
import type { Year } from "@/lib/year";

const selectClass =
  "min-h-11 w-full cursor-pointer rounded-lg border border-paper-line bg-paper px-3 text-ink hover:border-ink-muted disabled:cursor-not-allowed disabled:text-ink-muted";

export function StudyPicker({ year }: { year: Year }) {
  const t = useT();
  const choice = studyStore.use();
  const { status, subjects } = useCourses(year);
  const found = findFile(subjects, choice[year]);
  const subject = found?.subject;

  const pick = (id: string | undefined) => pickChapter(year, id);
  const options = (files: readonly { id: string; name: string }[]) =>
    files.map(({ id, name }) => (
      <option key={id} value={id}>
        {name}
      </option>
    ));
  const fileOptions = (label: string, files: readonly CourseFile[]) =>
    files.length > 0 && (
      <optgroup key={label} label={label}>
        {options(files.map((f) => ({ id: f.id, name: f.title })))}
      </optgroup>
    );

  return (
    <fieldset className="flex w-full max-w-md min-w-0 flex-col gap-3">
      <legend className="mb-3 font-serif text-lg font-semibold">{t.study.heading}</legend>
      <label className="flex flex-col gap-1 text-sm text-ink-muted">
        {t.study.subject}
        <select
          className={selectClass}
          value={subject?.id ?? ""}
          disabled={status !== "ready"}
          onChange={(e) => {
            const next = subjects.find((s) => s.id === e.target.value);
            pick((next?.files[0] ?? next?.older[0])?.id);
          }}
        >
          <option value="">{t.study.none}</option>
          {bySemester(subjects).map((group) =>
            group.semester ? (
              <optgroup key={group.semester} label={format(t.subjects.semester, { number: group.semester })}>
                {options(group.subjects)}
              </optgroup>
            ) : (
              options(group.subjects)
            ),
          )}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm text-ink-muted">
        {t.study.file}
        <select
          className={selectClass}
          value={found?.file.id ?? ""}
          disabled={!subject}
          onChange={(e) => pick(e.target.value)}
        >
          {!subject && <option value="">{t.study.none}</option>}
          {subject &&
            fileTypes.map((type) => fileOptions(t.files.types[type], subject.files.filter((f) => f.type === type)))}
          {subject && fileOptions(t.files.older, subject.older)}
        </select>
      </label>
      <CoursesStatus year={year} status={status} />
    </fieldset>
  );
}
