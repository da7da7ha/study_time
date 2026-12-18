"use client";

import { useEffect } from "react";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { LONG_BREAK_EVERY } from "@/lib/settings";
import { clock } from "@/lib/timer/clock";
import type { Mode } from "@/lib/timer/engine";
import { useSessionsToday } from "@/lib/tree/useSessionsToday";
import { Icon } from "./Icon";
import { useTimerContext } from "./TimerProvider";
import { TreeTimer } from "./TreeTimer";

const modes: readonly Mode[] = ["focus", "shortBreak", "longBreak"];

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest('input, textarea, select, button, a, summary, [contenteditable="true"], dialog[open]') !== null
  );
}

export function Timer() {
  const t = useT();
  const { state, remainingMs, folding, toggle, reset, skip, switchMode } = useTimerContext();
  const today = useSessionsToday();
  const display = clock(remainingMs);
  const modeLabel = t.timer.modes[state.mode];
  const isBreak = state.mode !== "focus";
  const progress = state.durationMs > 0 ? Math.min(1, Math.max(0, 1 - remainingMs / state.durationMs)) : 0;
  const done = state.focusCount % LONG_BREAK_EVERY;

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
    <section aria-labelledby="timer-heading" className="flex w-full flex-col items-center gap-6">
      <h2 id="timer-heading" className="sr-only">
        {t.timer.heading}
      </h2>

      <div role="group" aria-label={t.timer.modeGroup} className="flex rounded-xl border-2 border-paper-line p-0.5">
        {modes.map((mode) => {
          const active = mode === state.mode;
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={active}
              // A session that has started must be reset or skipped, so a stray click cannot lose it.
              disabled={!active && state.status !== "idle"}
              onClick={() => switchMode(mode)}
              className={`flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[9px] px-2 text-xs transition-colors duration-150 disabled:cursor-not-allowed @min-[26rem]:px-3 @min-[26rem]:text-sm ${
                active ? "bg-paper-line font-medium text-ink" : "text-ink-muted enabled:hover:text-ink"
              }`}
            >
              {active && <span aria-hidden="true" className="size-2 rounded-full bg-accent" />}
              {t.timer.modes[mode]}
            </button>
          );
        })}
      </div>

      <div className="relative size-72 @min-[26rem]:size-80 @min-[32rem]:size-88">
        <TreeTimer finished={today} isBreak={isBreak} progress={progress} closing={folding} />
        <span
          role="timer"
          aria-label={`${modeLabel} ${display}`}
          className={`absolute inset-0 flex items-center justify-center font-light tabular-nums ${
            display.length > 5 ? "text-5xl @min-[32rem]:text-6xl" : "text-[3.5rem] @min-[26rem]:text-[4rem] @min-[32rem]:text-[4.5rem]"
          }`}
        >
          {display}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1 @min-[26rem]:gap-3">
        <button
          type="button"
          onClick={reset}
          className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-2 text-ink-muted transition-colors duration-150 hover:text-ink @min-[26rem]:px-4"
        >
          <Icon name="reset" className="size-5 @min-[26rem]:hidden" />
          <span className="sr-only @min-[26rem]:not-sr-only">{t.timer.reset}</span>
        </button>
        <button
          type="button"
          onClick={toggle}
          className="min-h-12 flex min-w-32 cursor-pointer items-center justify-center gap-2 rounded-xl bg-ink px-5 text-lg font-medium text-paper transition-opacity duration-150 hover:opacity-90 @min-[26rem]:min-w-36"
        >
          <Icon name={state.status === "running" ? "pause" : "play"} />
          {primaryLabel}
        </button>
        <button
          type="button"
          onClick={skip}
          className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-2 text-ink-muted transition-colors duration-150 hover:text-ink @min-[26rem]:px-4"
        >
          <Icon name="next" className="size-5 @min-[26rem]:hidden" />
          <span className="sr-only @min-[26rem]:not-sr-only">{t.timer.skip}</span>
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
        <p className="sr-only">{format(t.timer.today, { count: today })}</p>
        <p className="sr-only">{format(t.timer.cycle, { done, total: LONG_BREAK_EVERY })}</p>
        <p className="text-sm text-ink-muted">{t.timer.spaceHint}</p>
      </div>
    </section>
  );
}
