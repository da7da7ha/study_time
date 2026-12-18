"use client";

import { createContext, use, useEffect, type ReactNode } from "react";
import { useT } from "@/lib/i18n/useLocale";
import { clock } from "@/lib/timer/clock";
import { useTimer } from "@/lib/timer/useTimer";
import { PageFold } from "./PageFold";

const TimerContext = createContext<ReturnType<typeof useTimer> | null>(null);

export function useTimerContext() {
  const timer = use(TimerContext);
  if (!timer) throw new Error("useTimerContext needs a TimerProvider above it");
  return timer;
}

/** Runs the one timer of the site from the root layout, so it goes on whatever page is open. */
export function TimerProvider({ children }: { children: ReactNode }) {
  const t = useT();
  const timer = useTimer();
  const { state, remainingMs, folding, endFold } = timer;
  const display = clock(remainingMs);
  const modeLabel = t.timer.modes[state.mode];
  const isBreak = state.mode !== "focus";

  useEffect(() => {
    document.documentElement.dataset.mode = isBreak ? "break" : "focus";
  }, [isBreak]);

  useEffect(() => {
    document.title = state.status === "idle" ? t.header.appName : `${display} · ${modeLabel}`;
  }, [display, modeLabel, state.status, t.header.appName]);

  return (
    <TimerContext value={timer}>
      {children}
      <p aria-live="polite" className="sr-only">
        {t.timer.announce[state.mode]}
      </p>
      {folding && <PageFold onDone={endFold} />}
    </TimerContext>
  );
}
