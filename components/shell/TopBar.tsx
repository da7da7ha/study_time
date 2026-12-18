"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { useTimerContext } from "@/components/TimerProvider";
import { findFile, semestersOf } from "@/lib/courses/catalog";
import { useCourses } from "@/lib/courses/useCourses";
import { format } from "@/lib/i18n/messages";
import { useLocale, useT } from "@/lib/i18n/useLocale";
import { studyStore } from "@/lib/study";
import { clock } from "@/lib/timer/clock";
import type { Year } from "@/lib/year";

type Props = {
  /** Missing on the first visit, when only the name and the language are useful. */
  year?: Year;
  menuOpen?: boolean;
  radioOpen?: boolean;
  onToggleMenu?: () => void;
  onChangeYear?: () => void;
  onOpenRadio?: () => void;
  helpOpen?: boolean;
  onToggleHelp?: () => void;
};

const button = "panel flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm text-ink-muted transition-colors duration-150 hover:border-ink-muted hover:text-ink";

export function TopBar({ year, menuOpen, radioOpen, onToggleMenu, onChangeYear, onOpenRadio, helpOpen, onToggleHelp }: Props) {
  const t = useT();

  return (
    <header className="flex shrink-0 items-stretch gap-2">
      {year && (
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          aria-label={t.nav.menu}
          onClick={onToggleMenu}
          className={`${button} desk:hidden`}
        >
          <Icon name={menuOpen ? "close" : "menu"} />
        </button>
      )}
      <Link
        href="/"
        className={`panel min-h-11 items-center px-4 font-serif font-semibold tracking-tight ${year ? "hidden min-[460px]:flex" : "flex"}`}
      >
        {t.header.appName}
      </Link>
      {year && <SubjectCodes key={year} year={year} />}
      <div className="flex flex-1 justify-center">{year && <Today />}</div>
      {year && <TimerPill />}
      {year && (
        <button
          id="help-opener"
          type="button"
          aria-expanded={helpOpen}
          aria-label={t.help.heading}
          title={t.help.heading}
          onClick={onToggleHelp}
          className={button}
        >
          <Icon name="help" />
          <span className="hidden md:inline">{t.help.tabs.chat}</span>
        </button>
      )}
      {year && (
        <button
          id="radio-opener"
          type="button"
          aria-expanded={radioOpen}
          aria-label={t.music.heading}
          title={t.music.heading}
          onClick={onOpenRadio}
          className={button}
        >
          <Icon name="radio" />
        </button>
      )}
      {year && (
        <button
          type="button"
          onClick={onChangeYear}
          aria-label={`${year} — ${format(t.header.changeYear, { year })}`}
          className={`${button} hidden font-medium sm:flex`}
        >
          {year}
        </button>
      )}
      <div className={year ? "hidden sm:flex" : "flex"}>
        <LanguageSwitch />
      </div>
    </header>
  );
}

/** Links to the subjects of one semester: all of them would not fit. */
function SubjectCodes({ year }: { year: Year }) {
  const t = useT();
  const path = usePathname();
  const { subjects } = useCourses(year);
  const picked = findFile(subjects, studyStore.use()[year])?.subject;
  const semesters = semestersOf(subjects);
  const [chosen, setChosen] = useState<number | null>(null);
  const open = subjects.find((s) => path === `/matieres/${s.slug}`);
  const semester = chosen ?? (open ?? picked)?.semester ?? semesters[0] ?? null;
  if (subjects.length === 0) return null;

  return (
    <nav aria-label={t.nav.shortcuts} className="panel hidden items-center gap-0.5 px-1.5 desk:flex">
      {semesters.length > 1 && (
        <div role="group" aria-label={t.nav.semester} className="mr-1 flex border-r-2 border-paper-line pr-1">
          {semesters.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === semester}
              aria-label={format(t.subjects.semester, { number: n })}
              onClick={() => setChosen(n)}
              className={`h-8 cursor-pointer rounded-lg px-1.5 text-xs transition-colors duration-150 hover:text-ink ${
                n === semester ? "bg-paper-line font-semibold text-ink" : "text-ink-muted"
              }`}
            >
              S{n}
            </button>
          ))}
        </div>
      )}
      {subjects
        .filter((s) => s.semester === semester)
        .map((s) => {
          const href = `/matieres/${s.slug}`;
          return (
            <Link
              key={s.id}
              href={href}
              title={s.name}
              aria-label={s.name}
              aria-current={path === href ? "page" : undefined}
              className={`flex h-8 items-center rounded-lg px-1.5 text-[11px] font-semibold transition-colors duration-150 hover:bg-paper-line hover:text-ink ${
                path === href ? "bg-paper-line text-ink" : "text-ink-muted"
              }`}
            >
              {s.code}
            </Link>
          );
        })}
    </nav>
  );
}

function Today() {
  const locale = useLocale();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 5_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <time dateTime={now.toISOString()} className="panel hidden items-center gap-2 px-4 text-sm text-ink-muted min-[90rem]:flex">
      <Icon name="clock" className="size-4" />
      {now.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" })}
      <span className="font-semibold text-ink tabular-nums">
        {now.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}
      </span>
    </time>
  );
}

function TimerPill() {
  const t = useT();
  const { state, remainingMs } = useTimerContext();

  return (
    <Link href="/" data-testid="timer-pill" className={button}>
      <Icon name="timer" className="size-4" />
      <span className="font-semibold text-ink tabular-nums">{clock(remainingMs)}</span>
      <span aria-hidden="true" className={`size-2 rounded-full ${state.status === "running" ? "bg-accent" : "bg-node-off"}`} />
      <span className="sr-only md:not-sr-only">{t.timer.modes[state.mode]}</span>
    </Link>
  );
}
