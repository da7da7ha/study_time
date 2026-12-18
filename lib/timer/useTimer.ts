"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { findFile } from "@/lib/courses/catalog";
import { loadedCourses } from "@/lib/courses/useCourses";
import { recordSession } from "@/lib/sessions";
import { settingsStore, toDurations } from "@/lib/settings";
import { createStore } from "@/lib/storage";
import { studyStore } from "@/lib/study";
import { shouldFold } from "@/lib/tree/fold";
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
  switchMode,
  tick,
  type Completion,
  type Mode,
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

/** The file being studied. If the course list could not be loaded, the saved choice is trusted. */
function pickedFile(): string | null {
  const year = yearStore.get();
  const id = year ? studyStore.get()[year] : undefined;
  if (!year || !id) return null;
  const { status, subjects } = loadedCourses(year);
  return status === "ready" && !findFile(subjects, id) ? null : id;
}

function onComplete(done: Completion) {
  if (done.mode === "focus") {
    recordSession({
      chapterId: pickedFile(),
      endedAt: done.endedAt,
      minutes: Math.round(done.durationMs / 60_000),
    });
  }
  if (settingsStore.get().chime) playChime();
}

function step(): { now: number; completed: Completion | null } {
  const now = Date.now();
  const { state, completed } = tick(currentState(), currentDurations(), now);
  if (completed) {
    timerStore.set(state);
    onComplete(completed);
  }
  return { now, completed };
}

export function useTimer() {
  const settings = settingsStore.use();
  const durations = useMemo(() => toDurations(settings), [settings]);
  const saved = timerStore.use();
  const state = useMemo(() => load(saved, durations), [saved, durations]);
  const [now, setNow] = useState(() => Date.now());
  const [folding, setFolding] = useState(false);

  const advance = useCallback(() => {
    const result = step();
    setNow(result.now);
    if (
      result.completed &&
      shouldFold(result.completed, {
        now: result.now,
        hidden: document.hidden,
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      })
    ) {
      setFolding(true);
    }
    return result;
  }, []);

  // Must run before the first tick: a session that ended while the page was closed is reset, not completed.
  useEffect(() => {
    const raw = timerStore.get();
    const restored = restore(raw, currentDurations(), Date.now());
    if (restored !== raw) timerStore.set(restored);
  }, []);

  useEffect(() => {
    const id = window.setInterval(advance, TICK_MS);
    document.addEventListener("visibilitychange", advance);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", advance);
    };
  }, [advance]);

  useEffect(() => {
    const current = currentState();
    const next = applyDurations(current, durations);
    if (next !== current) timerStore.set(next);
  }, [durations]);

  const act = useCallback((change: (s: TimerState, t: number) => TimerState) => {
    // A timer already past its end completes first; the click then does nothing.
    const { now: t, completed } = advance();
    if (!completed) timerStore.set(change(currentState(), t));
  }, [advance]);

  return {
    state,
    remainingMs: remaining(state, now),
    folding,
    endFold: useCallback(() => setFolding(false), []),
    toggle: useCallback(() => act((s, t) => (s.status === "running" ? pause(s, t) : start(s, t))), [act]),
    reset: useCallback(() => act((s) => reset(s, currentDurations())), [act]),
    switchMode: useCallback((mode: Mode) => act((s) => switchMode(s, mode, currentDurations())), [act]),
    skip: useCallback(() => act((s) => skip(s, currentDurations())), [act]),
  };
}
