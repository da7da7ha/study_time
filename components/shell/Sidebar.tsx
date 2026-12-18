"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { CoursesStatus } from "@/components/courses/CoursesStatus";
import { bySemester, findFile, type Subject } from "@/lib/courses/catalog";
import { typesIn } from "@/lib/courses/files";
import { countStudied } from "@/lib/courses/progress";
import { useCourses } from "@/lib/courses/useCourses";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { pickChapter, studyStore } from "@/lib/study";
import { useStudied } from "@/lib/studied";
import { years, type Year } from "@/lib/year";

type Props = { year: Year; open: boolean; onNavigate: () => void; onChangeYear: () => void };

const links = [
  { href: "/", icon: "study", label: "studyRoom" },
  { href: "/matieres", icon: "subjects", label: "subjects" },
  { href: "/galaxie", icon: "galaxy", label: "galaxy" },
] as const;

const credit = "underline underline-offset-2 hover:text-ink";

/** Always visible on wide screens. On small ones the menu button shows it above the page, pushing it down. */
export function Sidebar({ year, open, onNavigate, onChangeYear }: Props) {
  const t = useT();
  const path = usePathname();
  const { status, subjects } = useCourses(year);
  const studied = useStudied();
  const picked = findFile(subjects, studyStore.use()[year]);

  return (
    <div
      id="sidebar"
      className={`panel w-full shrink-0 flex-col desk:flex desk:w-[272px] ${open ? "flex" : "hidden"}`}
    >
      <div className="flex-1 px-2 py-2.5 desk:overflow-y-auto">
        <nav aria-label={t.nav.pages} className="grid gap-0.5">
          {links.map(({ href, icon, label }) => {
            const inside = path === href || path.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                aria-current={path === href ? "page" : undefined}
                className={`flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150 hover:text-ink ${
                  inside ? "bg-paper-line font-medium text-ink" : "text-ink-muted"
                }`}
              >
                <Icon name={icon} />
                {t.nav[label]}
              </Link>
            );
          })}
        </nav>
        <h2 className="px-2.5 pt-5 pb-1.5 text-xs tracking-[0.14em] text-ink-muted uppercase">{t.nav.subjects}</h2>
        <CoursesStatus year={year} status={status} />
        {bySemester(subjects).map((group) => (
          <section key={group.semester ?? year}>
            {group.semester && (
              <h3 className="px-2.5 pt-2 pb-1 text-xs text-ink-muted">
                {format(t.subjects.semester, { number: group.semester })}
              </h3>
            )}
            {group.subjects.map((subject) => (
              <SubjectTree
                key={subject.id}
                subject={subject}
                studied={studied}
                pickedId={picked?.file.id}
                unfold={picked?.subject === subject}
                onPick={(id) => pickChapter(year, id)}
                onNavigate={onNavigate}
              />
            ))}
          </section>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 border-t-2 border-paper-line px-3 py-2 sm:hidden">
        <button type="button" onClick={onChangeYear} className="min-h-11 cursor-pointer px-2 text-sm font-medium">
          {year} · {t.nav.changeYear}
        </button>
        <LanguageSwitch />
      </div>
      <div className="border-t-2 border-paper-line px-4 py-2.5 text-xs text-ink-muted">
        <p>
          {t.nav.courses} aliknis :{" "}
          {years.map((y) => (
            <a key={y} href={`https://github.com/aliknis/ISIMM-${y}-Info-Cours`} target="_blank" rel="noreferrer" className={`mr-1.5 ${credit}`}>
              {y}
            </a>
          ))}
        </p>
        <p>
          {t.nav.credit}{" "}
          <a href="https://github.com/Rayen12348/ghir-a9ra-barka" target="_blank" rel="noreferrer" className={credit}>
            ghir-a9ra-barka
          </a>
        </p>
      </div>
    </div>
  );
}

type TreeProps = {
  subject: Subject;
  studied: ReadonlySet<string>;
  pickedId: string | undefined;
  /** Opens the subject when it becomes true. Closing is left to the student. */
  unfold: boolean;
  onPick: (fileId: string) => void;
  onNavigate: () => void;
};

const summary =
  "flex min-h-8 cursor-pointer list-none items-center gap-2 rounded-lg px-2 hover:bg-paper-line [&::-webkit-details-marker]:hidden";
const chevron = "size-3.5 text-ink-muted transition-transform duration-200";

function SubjectTree({ subject, studied, pickedId, unfold, onPick, onNavigate }: TreeProps) {
  const t = useT();
  const { done, total } = countStudied(subject, studied);
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (unfold && ref.current) ref.current.open = true;
  }, [unfold]);

  return (
    <details ref={ref} className="group/subject">
      <summary className={summary}>
        <Icon name="chevron" className={`${chevron} group-open/subject:rotate-90`} />
        <span aria-hidden="true" className="grid h-6 min-w-7 place-items-center rounded-md bg-paper-line px-1 text-[10px] font-bold">
          {subject.code}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold" title={subject.name}>
          {subject.name}
        </span>
        <span className="text-xs text-ink-muted tabular-nums">
          <span aria-hidden="true">
            {done}/{total}
          </span>
          <span className="sr-only">{format(t.subjects.studied, { done, total })}</span>
        </span>
      </summary>
      <Link
        href={`/matieres/${subject.slug}`}
        onClick={onNavigate}
        className="ml-8 flex min-h-8 items-center text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
      >
        {t.nav.allFiles}
      </Link>
      {typesIn(subject.files).map((type) => (
        <details key={type} open={type === "Cours"} className="group/type ml-4">
          <summary className={`${summary} text-xs text-ink-muted`}>
            <Icon name="chevron" className={`${chevron} group-open/type:rotate-90`} />
            <span className="flex-1">{t.files.types[type]}</span>
            <span aria-hidden="true">{subject.files.filter((f) => f.type === type).length}</span>
          </summary>
          <ul className="ml-[15px] border-l border-node-off">
            {subject.files.filter((f) => f.type === type).map((file) => {
              const active = file.id === pickedId;
              return (
                <li key={file.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => onPick(file.id)}
                    className={`-ml-px flex min-h-8 w-full cursor-pointer items-center gap-2 border-l-2 px-2.5 text-left text-sm transition-colors duration-150 hover:text-ink ${
                      active ? "border-moss bg-paper-line font-medium text-ink" : "border-transparent text-ink-muted"
                    }`}
                  >
                    <span className="min-w-0 flex-1 truncate" title={file.title}>
                      {file.title}
                    </span>
                    {studied.has(file.id) && (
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
