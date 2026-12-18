"use client";

import Link from "next/link";
import type { Subject } from "@/data/sample-courses";
import { groupByType, nextChapter, subjectCode } from "@/lib/courses/progress";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { pickChapter } from "@/lib/study";
import type { Year } from "@/lib/year";

type Props = { subject: Subject; year: Year; studied: ReadonlySet<string> };

export function SubjectCard({ subject, year, studied }: Props) {
  const t = useT();
  const code = subjectCode(subject.name);
  const total = subject.chapters.length;
  const done = subject.chapters.filter((c) => studied.has(c.id)).length;
  const next = nextChapter(subject, studied);

  return (
    <li id={code} className="panel relative flex scroll-mt-4 flex-col gap-3 p-[18px] transition-colors duration-150 hover:border-ink-muted">
      <span aria-hidden="true" className="grid size-12 place-items-center rounded-xl bg-paper-line text-sm font-bold">
        {code}
      </span>
      <h2 className="font-serif text-lg leading-snug font-semibold">{subject.name}</h2>
      <ul className="flex flex-1 flex-wrap content-start gap-1.5">
        {groupByType(subject).map(({ type, chapters }) => (
          <li key={type} className="rounded-full border border-node-off px-2 py-0.5 text-xs text-ink-muted">
            {chapters.length} {type}
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-paper-line">
        <div className="h-full rounded-full bg-moss" style={{ width: `${total ? (100 * done) / total : 0}%` }} />
      </div>
      <p className="text-sm text-ink-muted">{format(t.subjects.studied, { done, total })}</p>
      {next && (
        <Link
          href="/"
          onClick={() => pickChapter(year, next.id)}
          className="flex min-h-11 items-center text-sm font-medium underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline"
        >
          {format(t.subjects.start, { chapter: next.title })}
        </Link>
      )}
    </li>
  );
}
