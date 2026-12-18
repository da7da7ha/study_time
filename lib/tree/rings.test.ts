import { describe, expect, it } from "vitest";
import { countToday, MAX_RINGS, ringPath, SLICE_BARK, SLICE_PICTURE, sliceRings, treeLayout } from "./rings";

const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).getTime();
const ended = (t: number) => ({ endedAt: t });
const distances = (path: string) => {
  const n = path.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return Array.from({ length: n.length / 2 }, (_, i) => Math.hypot(n[2 * i], n[2 * i + 1]));
};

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

describe("treeLayout", () => {
  it("has room for the ring being drawn during focus only", () => {
    expect(treeLayout(0, true)).toMatchObject({ rings: [] });
    expect(treeLayout(0, true).active).not.toBeNull();
    expect(treeLayout(0, false).active).toBeNull();
  });

  it("keeps the ring in the same place when it closes", () => {
    for (const done of [0, 3, 7, 12]) {
      const before = treeLayout(done, true);
      const after = treeLayout(done + 1, false);
      expect(after.rings.at(-1)).toBeCloseTo(before.active!);
      expect(after.bark).toBeCloseTo(before.bark);
    }
  });

  it("grows with each session, then makes rings thinner instead", () => {
    expect(treeLayout(3, false).bark).toBeGreaterThan(treeLayout(2, false).bark);
    expect(treeLayout(5, false).width).toBe(treeLayout(1, false).width);
    expect(treeLayout(12, false).width).toBeLessThan(treeLayout(5, false).width);
    expect(treeLayout(12, false).rings).toHaveLength(12);
  });

  it("never leaves its space or enters the center, even after a very long day", () => {
    for (const done of [0, 1, 6, 10, 20, 60]) {
      const tree = treeLayout(done, true);
      expect(tree.rings.length).toBeLessThanOrEqual(MAX_RINGS);
      expect(Math.max(...distances(ringPath(tree.bark)))).toBeLessThan(46.5);
      const inner = tree.rings[0] ?? tree.active!;
      expect(Math.min(...distances(ringPath(inner))) - tree.width / 2).toBeGreaterThan(32);
    }
  });
});

describe("ringPath", () => {
  it("draws the same closed shape every time", () => {
    expect(ringPath(20)).toBe(ringPath(20));
    expect(ringPath(20)).toMatch(/^M.*Z$/);
  });
});

describe("sliceRings", () => {
  it("has one ring per session, between the picture and the bark", () => {
    expect(sliceRings(0)).toEqual([]);
    for (const count of [1, 6, MAX_RINGS, MAX_RINGS + 9]) {
      const rings = sliceRings(count);
      expect(rings).toHaveLength(Math.min(count, MAX_RINGS));
      expect(rings[0]).toBeGreaterThan(SLICE_PICTURE);
      expect(rings.at(-1)).toBeLessThan(SLICE_BARK);
    }
  });
});
