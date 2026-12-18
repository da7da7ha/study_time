"use client";

import { useEffect } from "react";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { LONG_BREAK_EVERY } from "@/lib/settings";
import { useTimer } from "@/lib/timer/useTimer";

const RADIUS = 45;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function clock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest('input, textarea, select, button, a, summary, [contenteditable="true"], dialog[open]') !== null
  );
}

export function Timer() {
  const t = useT();
  const { state, remainingMs, toggle, reset, skip } = useTimer();
  const display = clock(remainingMs);
  const modeLabel = t.timer.modes[state.mode];
  const isBreak = state.mode !== "focus";
  const fraction = state.durationMs > 0 ? remainingMs / state.durationMs : 0;
  const done = state.focusCount % LONG_BREAK_EVERY;

  useEffect(() => {
    document.documentElement.dataset.mode = isBreak ? "break" : "focus";
  }, [isBreak]);

  useEffect(() => {
    document.title = state.status === "idle" ? t.header.appName : `${display} · ${modeLabel}`;
  }, [display, modeLabel, state.status, t.header.appName]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  const primaryLabel =
    state.status === "running" ? t.timer.pause : state.status === "paused" ? t.timer.resume : t.timer.start;

  return (
    <section aria-labelledby="timer-heading" className="flex flex-col items-center gap-6">
      <h2 id="timer-heading" className="sr-only">
        {t.timer.heading}
      </h2>

      <p className="flex items-center gap-2 text-sm font-medium tracking-widest text-ink uppercase">
        <span aria-hidden="true" className="size-2.5 rounded-full bg-accent" />
        {modeLabel}
      </p>
      <p aria-live="polite" className="sr-only">
        {t.timer.announce[state.mode]}
      </p>

      <div className="relative size-64 sm:size-72 lg:size-80">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="3" className="stroke-paper-line" />
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
            className="stroke-accent transition-[stroke-dashoffset] duration-300 ease-linear"
          />
        </svg>
        <span
          role="timer"
          aria-label={`${modeLabel} ${display}`}
          className="absolute inset-0 flex items-center justify-center text-6xl font-light tabular-nums sm:text-7xl lg:text-[5rem]"
        >
          {display}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-3">
        <button
          type="button"
          onClick={reset}
          className="min-h-11 cursor-pointer rounded-full px-2 text-ink-muted sm:px-4 transition-colors duration-150 hover:text-ink"
        >
          {t.timer.reset}
        </button>
        <button
          type="button"
          onClick={toggle}
          className="min-h-12 min-w-32 cursor-pointer sm:min-w-36 rounded-full bg-ink px-6 text-lg font-medium text-paper transition-opacity duration-150 hover:opacity-90"
        >
          {primaryLabel}
        </button>
        <button
          type="button"
          onClick={skip}
          className="min-h-11 cursor-pointer rounded-full px-2 text-ink-muted sm:px-4 transition-colors duration-150 hover:text-ink"
        >
          {t.timer.skip}
        </button>
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex gap-2" aria-hidden="true">
          {Array.from({ length: LONG_BREAK_EVERY }, (_, i) => (
            <span
              key={i}
              className={`size-2 rounded-full ${i < done ? "bg-moss" : "border border-ink-muted"}`}
            />
          ))}
        </div>
        <p className="sr-only">{format(t.timer.cycle, { done, total: LONG_BREAK_EVERY })}</p>
        <p className="text-sm text-ink-muted">{t.timer.spaceHint}</p>
      </div>
    </section>
  );
}
