"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { findChapter } from "@/data/sample-courses";
import { recordSession } from "@/lib/sessions";
import { settingsStore, toDurations } from "@/lib/settings";
import { createStore } from "@/lib/storage";
import { studyStore } from "@/lib/study";
import { yearStore } from "@/lib/year";
import { playChime } from "./chime";
import {
  applyDurations,
  load,
  pause,
  remaining,
  reset,
  restore,
  skip,
  start,
  tick,
  type Completion,
  type TimerState,
} from "./engine";

const TICK_MS = 250;

// Raw saved value, validated by `load` and `restore`.
const timerStore = createStore<unknown>("study_time.timer", (raw) => raw, null);

function currentDurations() {
  return toDurations(settingsStore.get());
}

function currentState(): TimerState {
  return load(timerStore.get(), currentDurations());
}

function onComplete(done: Completion) {
  if (done.mode === "focus") {
    const year = yearStore.get();
    const found = year ? findChapter(year, studyStore.get()[year]) : null;
    recordSession({
      chapterId: found?.chapter.id ?? null,
      endedAt: done.endedAt,
      minutes: Math.round(done.durationMs / 60_000),
    });
  }
  if (settingsStore.get().chime) playChime();
}

function step(): { now: number; completed: boolean } {
  const now = Date.now();
  const { state, completed } = tick(currentState(), currentDurations(), now);
  if (completed) {
    timerStore.set(state);
    onComplete(completed);
  }
  return { now, completed: completed !== null };
}

export function useTimer() {
  const settings = settingsStore.use();
  const durations = useMemo(() => toDurations(settings), [settings]);
  const saved = timerStore.use();
  const state = useMemo(() => load(saved, durations), [saved, durations]);
  const [now, setNow] = useState(() => Date.now());

  // Must run before the first tick: a session that ended while the page was closed is reset, not completed.
  useEffect(() => {
    const raw = timerStore.get();
    const restored = restore(raw, currentDurations(), Date.now());
    if (restored !== raw) timerStore.set(restored);
  }, []);

  useEffect(() => {
    const update = () => setNow(step().now);
    const id = window.setInterval(update, TICK_MS);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    const current = currentState();
    const next = applyDurations(current, durations);
    if (next !== current) timerStore.set(next);
  }, [durations]);

  const act = useCallback((change: (s: TimerState, t: number) => TimerState) => {
    // A timer already past its end completes first; the click then does nothing.
    const { now: t, completed } = step();
    if (!completed) timerStore.set(change(currentState(), t));
    setNow(t);
  }, []);

  return {
    state,
    remainingMs: remaining(state, now),
    durations,
    toggle: useCallback(() => act((s, t) => (s.status === "running" ? pause(s, t) : start(s, t))), [act]),
    reset: useCallback(() => act((s) => reset(s, currentDurations())), [act]),
    skip: useCallback(() => act((s) => skip(s, currentDurations())), [act]),
  };
}
