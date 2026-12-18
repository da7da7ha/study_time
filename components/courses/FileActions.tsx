"use client";

import { useRouter } from "next/navigation";
import type { CourseFile } from "@/lib/courses/catalog";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { pickChapter } from "@/lib/study";
import type { Year } from "@/lib/year";

const action =
  "inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-node-off px-2.5 whitespace-nowrap transition-colors duration-150 hover:border-ink-muted hover:bg-paper-line";

/** "Study this" picks the file and goes to the timer. "Open PDF" opens a new tab. */
export function FileActions({ file, year }: { file: CourseFile; year: Year }) {
  const t = useT();
  const router = useRouter();

  return (
    <span className="inline-flex gap-2">
      <button
        type="button"
        aria-label={format(t.files.studyFile, { title: file.title })}
        onClick={() => {
          pickChapter(year, file.id);
          router.push("/");
        }}
        className={action}
      >
        {t.files.study}
      </button>
      <a
        href={file.link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={format(t.files.openFile, { title: file.title })}
        className={action}
      >
        {t.files.open}
      </a>
    </span>
  );
}
