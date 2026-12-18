import { describe, expect, it } from "vitest";
import { createRateLimit } from "./rateLimit";

describe("createRateLimit", () => {
  it("allows a number of calls per window, for each address apart", () => {
    const allow = createRateLimit(2, 1000);
    expect([allow("a", 0), allow("a", 10), allow("a", 20), allow("b", 20)]).toEqual([true, true, false, true]);
  });

  it("frees a place as each call gets old, and refused calls do not count", () => {
    const allow = createRateLimit(2, 1000);
    allow("a", 0);
    allow("a", 900);
    expect(allow("a", 999)).toBe(false);
    expect(allow("a", 1000)).toBe(true);
    expect(allow("a", 1001)).toBe(false);
  });

  it("forgets addresses that went quiet", () => {
    const allow = createRateLimit(1, 1000);
    for (let i = 0; i < 50; i++) allow(`ip${i}`, 0);
    allow("new", 5000);
    expect(allow.size()).toBe(1);
  });
});
