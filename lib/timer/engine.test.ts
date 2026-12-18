import { describe, expect, it } from "vitest";
import {
  applyDurations,
  initialState,
  load,
  pause,
  remaining,
  reset,
  restore,
  skip,
  start,
  switchMode,
  tick,
  type Durations,
  type TimerState,
} from "./engine";

const MIN = 60_000;
const d: Durations = { focus: 25 * MIN, shortBreak: 5 * MIN, longBreak: 15 * MIN, longBreakEvery: 4 };
const T0 = 1_700_000_000_000;

function finishFocus(state: TimerState, now: number) {
  const running = start(state, now);
  return tick(running, d, now + running.durationMs);
}

describe("initial state", () => {
  it("is an idle focus session with the full duration", () => {
    const s = initialState(d);
    expect(s).toMatchObject({ mode: "focus", status: "idle", endsAt: null, remainingMs: 25 * MIN, focusCount: 0 });
    expect(remaining(s, T0)).toBe(25 * MIN);
  });
});

describe("start", () => {
  it("sets endsAt from now and the remaining time", () => {
    const s = start(initialState(d), T0);
    expect(s.status).toBe("running");
    expect(s.endsAt).toBe(T0 + 25 * MIN);
  });

  it("does nothing when already running", () => {
    const s = start(initialState(d), T0);
    expect(start(s, T0 + 10 * MIN)).toBe(s);
  });
});

describe("remaining time", () => {
  it("is computed from endsAt, not from counted ticks", () => {
    const s = start(initialState(d), T0);
    expect(remaining(s, T0 + 1)).toBe(25 * MIN - 1);
    // A background tab that skipped every tick still gets the right value.
    expect(remaining(s, T0 + 20 * MIN)).toBe(5 * MIN);
  });

  it("never goes below zero", () => {
    const s = start(initialState(d), T0);
    expect(remaining(s, T0 + 99 * MIN)).toBe(0);
  });
});

describe("pause and resume", () => {
  it("pause freezes the remaining time", () => {
    const s = pause(start(initialState(d), T0), T0 + 10 * MIN);
    expect(s).toMatchObject({ status: "paused", endsAt: null, remainingMs: 15 * MIN });
    expect(remaining(s, T0 + 60 * MIN)).toBe(15 * MIN);
  });

  it("resume continues from where it stopped", () => {
    const paused = pause(start(initialState(d), T0), T0 + 10 * MIN);
    const resumed = start(paused, T0 + 30 * MIN);
    expect(resumed.status).toBe("running");
    expect(resumed.endsAt).toBe(T0 + 45 * MIN);
    expect(remaining(resumed, T0 + 40 * MIN)).toBe(5 * MIN);
  });

  it("pause does nothing when not running", () => {
    const s = initialState(d);
    expect(pause(s, T0)).toBe(s);
  });
});

describe("tick", () => {
  it("reports nothing before the end", () => {
    const s = start(initialState(d), T0);
    const r = tick(s, d, T0 + 24 * MIN);
    expect(r).toEqual({ state: s, completed: null });
  });

  it("completes a focus session at zero and moves to an idle short break", () => {
    const r = finishFocus(initialState(d), T0);
    expect(r.completed).toEqual({ mode: "focus", endedAt: T0 + 25 * MIN, durationMs: 25 * MIN });
    expect(r.state).toMatchObject({
      mode: "shortBreak",
      status: "idle",
      endsAt: null,
      remainingMs: 5 * MIN,
      focusCount: 1,
    });
  });

  it("still completes when the first tick comes long after the end (throttled tab)", () => {
    const s = start(initialState(d), T0);
    const r = tick(s, d, T0 + 40 * MIN);
    expect(r.completed?.endedAt).toBe(T0 + 25 * MIN);
  });

  it("moves from a break back to focus without counting it", () => {
    const afterFocus = finishFocus(initialState(d), T0).state;
    const brk = start(afterFocus, T0 + 30 * MIN);
    const r = tick(brk, d, T0 + 35 * MIN);
    expect(r.completed?.mode).toBe("shortBreak");
    expect(r.state).toMatchObject({ mode: "focus", status: "idle", focusCount: 1 });
  });
});

describe("long break", () => {
  it("comes after every 4 focus sessions", () => {
    let s = initialState(d);
    let now = T0;
    const modes: string[] = [];
    for (let i = 0; i < 8; i++) {
      const r = finishFocus(s, now);
      now += 60 * MIN;
      modes.push(r.state.mode);
      s = skip(r.state, d);
    }
    expect(modes).toEqual([
      "shortBreak", "shortBreak", "shortBreak", "longBreak",
      "shortBreak", "shortBreak", "shortBreak", "longBreak",
    ]);
    expect(s.focusCount).toBe(8);
  });

  it("uses the long break duration", () => {
    let s = initialState(d);
    for (let i = 0; i < 4; i++) {
      const r = finishFocus(s, T0 + i * 60 * MIN);
      s = i < 3 ? skip(r.state, d) : r.state;
    }
    expect(s).toMatchObject({ mode: "longBreak", remainingMs: 15 * MIN, durationMs: 15 * MIN });
  });
});

describe("skip", () => {
  it("skipping focus goes to a break without counting a session", () => {
    const s = skip(start(initialState(d), T0), d);
    expect(s).toMatchObject({ mode: "shortBreak", status: "idle", focusCount: 0, remainingMs: 5 * MIN });
  });

  it("skipping focus always leads to a short break, even the 4th in a cycle", () => {
    let s = initialState(d);
    for (let i = 0; i < 3; i++) s = skip(finishFocus(s, T0 + i * 60 * MIN).state, d);
    expect(s.focusCount).toBe(3);
    expect(skip(s, d)).toMatchObject({ mode: "shortBreak", remainingMs: 5 * MIN, focusCount: 3 });
  });

  it("skipping a break goes back to focus", () => {
    const brk = skip(initialState(d), d);
    expect(skip(brk, d)).toMatchObject({ mode: "focus", status: "idle", remainingMs: 25 * MIN });
  });
});

describe("reset", () => {
  it("returns the current mode to idle with its full duration, without counting", () => {
    const s = reset(pause(start(initialState(d), T0), T0 + 10 * MIN), d);
    expect(s).toMatchObject({ mode: "focus", status: "idle", endsAt: null, remainingMs: 25 * MIN, focusCount: 0 });
  });
});

describe("applyDurations", () => {
  it("updates an idle timer", () => {
    const s = applyDurations(initialState(d), { ...d, focus: 50 * MIN });
    expect(s).toMatchObject({ remainingMs: 50 * MIN, durationMs: 50 * MIN });
  });

  it("leaves a running or paused timer alone", () => {
    const running = start(initialState(d), T0);
    expect(applyDurations(running, { ...d, focus: 50 * MIN })).toBe(running);
    const paused = pause(running, T0 + MIN);
    expect(applyDurations(paused, { ...d, focus: 50 * MIN })).toBe(paused);
  });
});

describe("restore after reload", () => {
  it("keeps a running timer that has not ended", () => {
    const s = start(initialState(d), T0);
    const saved = JSON.parse(JSON.stringify(s)) as unknown;
    expect(restore(saved, d, T0 + 10 * MIN)).toEqual(s);
    expect(remaining(restore(saved, d, T0 + 10 * MIN), T0 + 10 * MIN)).toBe(15 * MIN);
  });

  it("keeps a paused timer", () => {
    const s = pause(start(initialState(d), T0), T0 + 10 * MIN);
    expect(restore(JSON.parse(JSON.stringify(s)), d, T0 + 99 * MIN)).toEqual(s);
  });

  it("resets a session that ended while the page was closed, without completing it", () => {
    const s = { ...start(initialState(d), T0), focusCount: 2 };
    const restored = restore(JSON.parse(JSON.stringify(s)), d, T0 + 30 * MIN);
    expect(restored).toMatchObject({ mode: "focus", status: "idle", endsAt: null, remainingMs: 25 * MIN, focusCount: 2 });
  });

  it("falls back to a fresh timer for missing or broken data", () => {
    expect(restore(null, d, T0)).toEqual(initialState(d));
    expect(restore({ mode: "nap", status: "running" }, d, T0)).toEqual(initialState(d));
    expect(restore({ ...initialState(d), remainingMs: -5 }, d, T0)).toEqual(initialState(d));
  });
});

describe("load", () => {
  it("returns valid saved data as is, even if it has ended", () => {
    const s = start(initialState(d), T0);
    expect(load(s, d)).toBe(s);
  });

  it("returns a fresh timer for broken data", () => {
    expect(load("nope", d)).toEqual(initialState(d));
  });
});

describe("switchMode", () => {
  it("picks a mode by hand while idle, without counting a session", () => {
    const s = { ...initialState(d), focusCount: 2 };
    expect(switchMode(s, "longBreak", d)).toMatchObject({ mode: "longBreak", status: "idle", remainingMs: 15 * MIN, focusCount: 2 });
    expect(switchMode(switchMode(s, "shortBreak", d), "focus", d)).toEqual(s);
  });

  it("never throws away a session that is running or paused", () => {
    const running = start(initialState(d), T0);
    expect(switchMode(running, "shortBreak", d)).toBe(running);
    const paused = pause(running, T0 + MIN);
    expect(switchMode(paused, "shortBreak", d)).toBe(paused);
  });
});
