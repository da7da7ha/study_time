"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { useTimerContext } from "@/components/TimerProvider";
import { sampleCourses } from "@/data/sample-courses";
import { subjectCode } from "@/lib/courses/progress";
import { format } from "@/lib/i18n/messages";
import { useLocale, useT } from "@/lib/i18n/useLocale";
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
};

const button = "panel flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm text-ink-muted transition-colors duration-150 hover:border-ink-muted hover:text-ink";

export function TopBar({ year, menuOpen, radioOpen, onToggleMenu, onChangeYear, onOpenRadio }: Props) {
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
        className={`panel min-h-11 items-center px-4 font-serif font-semibold tracking-tight ${year ? "hidden min-[420px]:flex" : "flex"}`}
      >
        {t.header.appName}
      </Link>
      {year && (
        <nav aria-label={t.nav.shortcuts} className="panel hidden items-center gap-1 px-1.5 desk:flex">
          {sampleCourses[year].map((subject) => {
            const code = subjectCode(subject.name);
            return (
              <Link
                key={subject.id}
                href={`/matieres#${code}`}
                title={subject.name}
                className="flex h-8 items-center rounded-lg px-2 text-xs font-semibold tracking-wide text-ink-muted transition-colors duration-150 hover:bg-paper-line hover:text-ink"
              >
                {code}
              </Link>
            );
          })}
        </nav>
      )}
      <div className="flex flex-1 justify-center">{year && <Today />}</div>
      {year && <TimerPill />}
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

function Today() {
  const locale = useLocale();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 5_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <time dateTime={now.toISOString()} className="panel hidden items-center gap-2 px-4 text-sm text-ink-muted desk:flex">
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
      <span className="sr-only sm:not-sr-only">{t.timer.modes[state.mode]}</span>
    </Link>
  );
}
