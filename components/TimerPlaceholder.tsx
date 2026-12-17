"use client";

import { useT } from "@/lib/i18n/useLocale";

export function TimerPlaceholder() {
  const t = useT();

  return (
    <section aria-labelledby="timer-heading" className="flex flex-col items-center gap-6 text-center">
      <h1 id="timer-heading" className="sr-only">
        {t.timer.heading}
      </h1>
      <p className="text-sm font-medium uppercase tracking-widest text-ink-muted">
        {t.timer.focus}
      </p>
      <div className="flex size-64 items-center justify-center rounded-full border-8 border-paper-line sm:size-72">
        <span className="font-serif text-6xl font-medium tabular-nums">25:00</span>
      </div>
      <p className="max-w-prose text-base text-ink-muted">{t.timer.comingSoon}</p>
    </section>
  );
}
