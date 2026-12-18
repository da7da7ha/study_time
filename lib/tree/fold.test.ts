import { describe, expect, it } from "vitest";
import { flapPoints, foldLength, shouldFold } from "./fold";

const done = { mode: "focus" as const, endedAt: 1000, durationMs: 60_000 };
const calm = { now: 1200, hidden: false, reducedMotion: false };

describe("shouldFold", () => {
  it("folds when focus ends by itself in front of the student", () => {
    expect(shouldFold(done, calm)).toBe(true);
  });

  it("does not fold after a break, in a hidden tab or with reduced motion", () => {
    expect(shouldFold({ ...done, mode: "shortBreak" }, calm)).toBe(false);
    expect(shouldFold(done, { ...calm, hidden: true })).toBe(false);
    expect(shouldFold(done, { ...calm, reducedMotion: true })).toBe(false);
  });

  it("does not fold when the end is noticed late, after coming back to the tab", () => {
    expect(shouldFold(done, { ...calm, now: 1000 + 10_000 })).toBe(false);
  });
});

describe("flapPoints", () => {
  it("is empty before the fold starts", () => {
    expect(flapPoints(800, 600, 0)).toEqual([]);
  });

  it("mirrors the lifted corner across the crease", () => {
    // Crease cutting 100 px up and 100 px along from the bottom left corner.
    const points = flapPoints(800, 600, 100 / Math.SQRT2).map(([x, y]) => [Math.round(x), Math.round(y)]);
    expect(points).toHaveLength(3);
    expect(points).toEqual(expect.arrayContaining([[0, 500], [100, 600], [100, 500]]));
  });

  it("has left the page when the fold is over", () => {
    const points = flapPoints(800, 600, foldLength(800, 600));
    expect(points.every(([x, y]) => x >= 799.9 || y <= 0.1)).toBe(true);
  });
});
