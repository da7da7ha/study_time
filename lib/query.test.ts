import { describe, expect, it } from "vitest";
import { cleanQuery } from "./query";

describe("cleanQuery", () => {
  it("makes equal searches identical, so they share one cached answer", () => {
    expect(cleanQuery("  Lo-Fi   Piano ")).toBe("lo-fi piano");
    expect(cleanQuery("E\u0301tude")).toBe(cleanQuery("étude"));
  });

  it("refuses what is too short or too long", () => {
    expect(cleanQuery(" a ")).toBeNull();
    expect(cleanQuery("")).toBeNull();
    expect(cleanQuery("x".repeat(100))).toHaveLength(100);
    expect(cleanQuery("x".repeat(101))).toBeNull();
    expect(cleanQuery("x".repeat(101), 200)).toHaveLength(101);
  });
});
