"use client";

import { useT } from "@/lib/i18n/useLocale";
import { loadCourses, type Courses } from "@/lib/courses/useCourses";
import type { Year } from "@/lib/year";

/** Shown while the course list is not there. Nothing once it is. */
export function CoursesStatus({ year, status }: { year: Year; status: Courses["status"] }) {
  const t = useT();
  if (status === "ready") return null;

  return (
    <div className="flex flex-wrap items-center gap-x-3 px-2.5 py-2 text-sm text-ink-muted">
      <p role="status">{status === "error" ? t.courses.error : t.courses.loading}</p>
      {status === "error" && (
        <button
          type="button"
          onClick={() => void loadCourses(year)}
          className="min-h-11 cursor-pointer font-medium text-ink underline underline-offset-4"
        >
          {t.courses.retry}
        </button>
      )}
    </div>
  );
}
