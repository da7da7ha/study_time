export type Mode = "focus" | "shortBreak" | "longBreak";
export type Status = "idle" | "running" | "paused";

export type Durations = {
  focus: number;
  shortBreak: number;
  longBreak: number;
  longBreakEvery: number;
};

export type TimerState = {
  mode: Mode;
  status: Status;
  /** Set only while running. Remaining time is always derived from it. */
  endsAt: number | null;
  /** Remaining time while idle or paused. */
  remainingMs: number;
  durationMs: number;
  /** Focus sessions that reached zero on their own. */
  focusCount: number;
};

export type Completion = { mode: Mode; endedAt: number; durationMs: number };

const modes: readonly Mode[] = ["focus", "shortBreak", "longBreak"];
const statuses: readonly Status[] = ["idle", "running", "paused"];

function idle(mode: Mode, d: Durations, focusCount: number): TimerState {
  return { mode, status: "idle", endsAt: null, remainingMs: d[mode], durationMs: d[mode], focusCount };
}

export function initialState(d: Durations): TimerState {
  return idle("focus", d, 0);
}

export function remaining(s: TimerState, now: number): number {
  if (s.status === "running" && s.endsAt !== null) return Math.max(0, s.endsAt - now);
  return s.remainingMs;
}

export function start(s: TimerState, now: number): TimerState {
  if (s.status === "running") return s;
  return { ...s, status: "running", endsAt: now + s.remainingMs };
}

export function pause(s: TimerState, now: number): TimerState {
  if (s.status !== "running") return s;
  return { ...s, status: "paused", endsAt: null, remainingMs: remaining(s, now) };
}

export function reset(s: TimerState, d: Durations): TimerState {
  return idle(s.mode, d, s.focusCount);
}

function breakAfter(focusCount: number, d: Durations): Mode {
  return focusCount > 0 && focusCount % d.longBreakEvery === 0 ? "longBreak" : "shortBreak";
}

/** A skipped focus session is not counted and always leads to a short break. */
export function skip(s: TimerState, d: Durations): TimerState {
  if (s.mode === "focus") return idle("shortBreak", d, s.focusCount);
  return idle("focus", d, s.focusCount);
}

/** Picks a mode by hand. A session that has started is kept: it must be reset or skipped first. */
export function switchMode(s: TimerState, mode: Mode, d: Durations): TimerState {
  return s.status === "idle" ? idle(mode, d, s.focusCount) : s;
}

export function tick(s: TimerState, d: Durations, now: number): { state: TimerState; completed: Completion | null } {
  if (s.status !== "running" || s.endsAt === null || now < s.endsAt) return { state: s, completed: null };

  const completed: Completion = { mode: s.mode, endedAt: s.endsAt, durationMs: s.durationMs };
  if (s.mode === "focus") {
    const focusCount = s.focusCount + 1;
    return { state: idle(breakAfter(focusCount, d), d, focusCount), completed };
  }
  return { state: idle("focus", d, s.focusCount), completed };
}

export function applyDurations(s: TimerState, d: Durations): TimerState {
  if (s.status !== "idle" || (s.remainingMs === d[s.mode] && s.durationMs === d[s.mode])) return s;
  return idle(s.mode, d, s.focusCount);
}

function isTimerState(value: unknown): value is TimerState {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const isCount = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0;
  return (
    modes.includes(v.mode as Mode) &&
    statuses.includes(v.status as Status) &&
    isCount(v.remainingMs) &&
    isCount(v.durationMs) &&
    Number.isInteger(v.focusCount) &&
    isCount(v.focusCount) &&
    (v.status === "running" ? isCount(v.endsAt) : v.endsAt === null)
  );
}

/** Validates saved data without looking at the clock. */
export function load(saved: unknown, d: Durations): TimerState {
  return isTimerState(saved) ? saved : initialState(d);
}

/**
 * Loads a saved timer after a reload. A session that ended while the page
 * was closed is reset, not completed: only a timer that reaches zero while
 * the page is open counts.
 */
export function restore(saved: unknown, d: Durations, now: number): TimerState {
  if (!isTimerState(saved)) return initialState(d);
  if (saved.status === "running" && saved.endsAt !== null && saved.endsAt <= now) {
    return idle(saved.mode, d, saved.focusCount);
  }
  return saved;
}
