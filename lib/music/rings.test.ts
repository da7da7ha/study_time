import { describe, expect, it } from "vitest";
import { countToday, MAX_RINGS, ringPath, woodSlice } from "./rings";

const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).getTime();
const ended = (t: number) => ({ endedAt: t });

describe("countToday", () => {
  it("counts only sessions that ended today, in local time", () => {
    const sessions = [ended(at(17, 23, 59)), ended(at(18, 0, 0)), ended(at(18, 9)), ended(at(19, 0, 0))];
    expect(countToday(sessions, at(18, 12))).toBe(2);
  });

  it("starts again at midnight", () => {
    const sessions = [ended(at(18, 23, 50))];
    expect(countToday(sessions, at(18, 23, 59))).toBe(1);
    expect(countToday(sessions, at(19, 0, 0))).toBe(0);
  });
});

describe("woodSlice", () => {
  it("has no growth rings before the first session", () => {
    expect(woodSlice(0).rings).toEqual([]);
  });

  it("adds one wider ring per session and the bark grows around it", () => {
    const three = woodSlice(3);
    expect(three.rings).toHaveLength(3);
    expect([...three.rings].sort((a, b) => a - b)).toEqual(three.rings);
    expect(three.bark).toBeGreaterThan(three.rings[2]);
    expect(three.bark).toBeGreaterThan(woodSlice(2).bark);
  });

  it("stops growing at the limit and stays inside the drawing", () => {
    const full = woodSlice(MAX_RINGS + 20);
    expect(full.rings).toHaveLength(MAX_RINGS);
    const numbers = ringPath(full.bark).match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(Math.max(...numbers.map(Math.abs))).toBeLessThan(49);
  });
});

describe("ringPath", () => {
  it("draws the same closed shape every time", () => {
    expect(ringPath(20)).toBe(ringPath(20));
    expect(ringPath(20)).toMatch(/^M.*Z$/);
  });
});
