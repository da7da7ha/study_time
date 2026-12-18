import { describe, expect, it } from "vitest";
import { circle, countStudied, studiedIds } from "./progress";

const session = (chapterId: string | null, endedAt = 100) => ({ chapterId, endedAt, minutes: 25 });

describe("studiedIds", () => {
  it("counts a file after a finished session, and ignores sessions without a file", () => {
    expect([...studiedIds([session("a"), session("a", 200), session(null)], {})]).toEqual(["a"]);
  });

  it("counts a file ticked by hand", () => {
    expect([...studiedIds([], { a: { studied: true, at: 1 }, b: { studied: false, at: 1 } })]).toEqual(["a"]);
  });

  it("lets a later untick win over a session, and a later session win over an untick", () => {
    const marks = { a: { studied: false, at: 150 } };
    expect(studiedIds([session("a", 100)], marks).has("a")).toBe(false);
    expect(studiedIds([session("a", 100), session("a", 200)], marks).has("a")).toBe(true);
    expect(studiedIds([session("a", 200), session("a", 100)], marks).has("a")).toBe(true);
  });
});

describe("countStudied", () => {
  it("counts current files only", () => {
    const f = (id: string) => ({ id }) as never;
    const subject = { files: [f("a"), f("b"), f("c")], older: [f("old")] };
    expect(countStudied(subject, new Set(["a", "old", "elsewhere"]))).toEqual({ done: 1, total: 3 });
  });
});

describe("circle", () => {
  it("starts at the top and goes clockwise, in percent of the box", () => {
    expect(circle(4, 40)).toEqual([{ x: 50, y: 10 }, { x: 90, y: 50 }, { x: 50, y: 90 }, { x: 10, y: 50 }]);
    expect(circle(0, 40)).toEqual([]);
  });
});
