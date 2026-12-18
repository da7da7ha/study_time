"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { findChapter, sampleCourses, type Subject } from "@/data/sample-courses";
import { groupByType, studiedIds, subjectCode } from "@/lib/courses/progress";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { sessionsStore } from "@/lib/sessions";
import { pickChapter, studyStore } from "@/lib/study";
import type { Year } from "@/lib/year";

type Props = { year: Year; open: boolean; onNavigate: () => void; onChangeYear: () => void };

const links = [
  { href: "/", icon: "study", label: "studyRoom" },
  { href: "/matieres", icon: "subjects", label: "subjects" },
] as const;

/** Always visible on wide screens. On small ones the menu button shows it above the page, pushing it down. */
export function Sidebar({ year, open, onNavigate, onChangeYear }: Props) {
  const t = useT();
  const path = usePathname();
  const studied = studiedIds(sessionsStore.use());
  const picked = findChapter(year, studyStore.use()[year]);

  return (
    <div
      id="sidebar"
      className={`panel w-full shrink-0 flex-col desk:flex desk:w-[272px] ${open ? "flex" : "hidden"}`}
    >
      <div className="flex-1 px-2 py-2.5 desk:overflow-y-auto">
        <nav aria-label={t.nav.pages} className="grid gap-0.5">
          {links.map(({ href, icon, label }) => (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={path === href ? "page" : undefined}
              className={`flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150 hover:text-ink ${
                path === href ? "bg-paper-line font-medium text-ink" : "text-ink-muted"
              }`}
            >
              <Icon name={icon} />
              {t.nav[label]}
            </Link>
          ))}
        </nav>
        <h2 className="px-2.5 pt-5 pb-1.5 text-xs tracking-[0.14em] text-ink-muted uppercase">{t.nav.subjects}</h2>
        {sampleCourses[year].map((subject, i) => (
          <SubjectTree
            key={subject.id}
            subject={subject}
            studied={studied}
            pickedId={picked?.chapter.id}
            unfold={picked ? picked.subject.id === subject.id : i === 0}
            onPick={(id) => pickChapter(year, id)}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 border-t-2 border-paper-line px-3 py-2 sm:hidden">
        <button type="button" onClick={onChangeYear} className="min-h-11 cursor-pointer px-2 text-sm font-medium">
          {year} · {t.nav.changeYear}
        </button>
        <LanguageSwitch />
      </div>
      <p className="border-t-2 border-paper-line px-4 py-2.5 text-xs text-ink-muted">
        {t.nav.credit}{" "}
        <a href="https://github.com/Rayen12348/ghir-a9ra-barka" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
          ghir-a9ra-barka
        </a>
      </p>
    </div>
  );
}

type TreeProps = {
  subject: Subject;
  studied: ReadonlySet<string>;
  pickedId: string | undefined;
  /** Opens the subject when it becomes true. Closing is left to the student. */
  unfold: boolean;
  onPick: (chapterId: string) => void;
};

const summary =
  "flex min-h-8 cursor-pointer list-none items-center gap-2 rounded-lg px-2 hover:bg-paper-line [&::-webkit-details-marker]:hidden";
const chevron = "size-3.5 text-ink-muted transition-transform duration-200";

function SubjectTree({ subject, studied, pickedId, unfold, onPick }: TreeProps) {
  const t = useT();
  const done = subject.chapters.filter((c) => studied.has(c.id)).length;

  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (unfold && ref.current) ref.current.open = true;
  }, [unfold]);

  return (
    <details ref={ref} className="group/subject">
      <summary className={summary}>
        <Icon name="chevron" className={`${chevron} group-open/subject:rotate-90`} />
        <span aria-hidden="true" className="grid h-6 min-w-7 place-items-center rounded-md bg-paper-line px-1 text-[10px] font-bold">
          {subjectCode(subject.name)}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold" title={subject.name}>
          {subject.name}
        </span>
        <span className="text-xs text-ink-muted tabular-nums">
          <span aria-hidden="true">
            {done}/{subject.chapters.length}
          </span>
          <span className="sr-only">{format(t.subjects.studied, { done, total: subject.chapters.length })}</span>
        </span>
      </summary>
      {groupByType(subject).map(({ type, chapters }) => (
        <details key={type} open className="group/type ml-4">
          <summary className={`${summary} text-xs text-ink-muted`}>
            <Icon name="chevron" className={`${chevron} group-open/type:rotate-90`} />
            <span className="flex-1">{type}</span>
            <span aria-hidden="true">{chapters.length}</span>
          </summary>
          <ul className="ml-[15px] border-l border-node-off">
            {chapters.map((chapter) => {
              const active = chapter.id === pickedId;
              return (
                <li key={chapter.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => onPick(chapter.id)}
                    className={`-ml-px flex min-h-8 w-full cursor-pointer items-center gap-2 border-l-2 px-2.5 text-left text-sm transition-colors duration-150 hover:text-ink ${
                      active ? "border-moss bg-paper-line font-medium text-ink" : "border-transparent text-ink-muted"
                    }`}
                  >
                    <span className="min-w-0 flex-1 truncate" title={chapter.title}>
                      {chapter.title}
                    </span>
                    {studied.has(chapter.id) && (
                      <>
                        <Icon name="check" className="size-4 text-moss" />
                        <span className="sr-only">({t.subjects.done})</span>
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </details>
  );
}
