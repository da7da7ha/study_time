"use client";

import { createStore } from "./storage";
import type { Durations } from "./timer/engine";

export type Settings = {
  focusMin: number;
  shortBreakMin: number;
  longBreakMin: number;
  chime: boolean;
};

export const LONG_BREAK_EVERY = 4;

export const limits = {
  focusMin: { min: 1, max: 120 },
  shortBreakMin: { min: 1, max: 60 },
  longBreakMin: { min: 1, max: 60 },
} as const;

export const defaultSettings: Settings = { focusMin: 25, shortBreakMin: 5, longBreakMin: 15, chime: false };

export function clampMinutes(key: keyof typeof limits, value: number): number {
  const { min, max } = limits[key];
  if (!Number.isFinite(value)) return defaultSettings[key];
  return Math.min(max, Math.max(min, Math.round(value)));
}

function parse(raw: unknown): Settings | null {
  if (typeof raw !== "object" || raw === null) return null;
  const v = raw as Record<string, unknown>;
  const num = (key: keyof typeof limits) => {
    const value = v[key];
    return clampMinutes(key, typeof value === "number" ? value : NaN);
  };
  return {
    focusMin: num("focusMin"),
    shortBreakMin: num("shortBreakMin"),
    longBreakMin: num("longBreakMin"),
    chime: v.chime === true,
  };
}

export const settingsStore = createStore<Settings>("study_time.settings", parse, defaultSettings);

export function toDurations(s: Settings): Durations {
  return {
    focus: s.focusMin * 60_000,
    shortBreak: s.shortBreakMin * 60_000,
    longBreak: s.longBreakMin * 60_000,
    longBreakEvery: LONG_BREAK_EVERY,
  };
}
