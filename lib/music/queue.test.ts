import { describe, expect, it } from "vitest";
import { afterFailure, MAX_FAILURES, step, type Queue } from "./queue";

const queue = (index: number, length = 3): Queue<string> => ({ tracks: ["a", "b", "c", "d", "e"].slice(0, length), index });

describe("step", () => {
  it("goes to the next and the previous track", () => {
    expect(step(queue(0), 1)?.index).toBe(1);
    expect(step(queue(2), -1)?.index).toBe(1);
  });

  it("stops after the last track", () => {
    expect(step(queue(2), 1)).toBeNull();
  });

  it("starts the first track again when there is nothing before it", () => {
    expect(step(queue(0), -1)?.index).toBe(0);
  });
});

describe("afterFailure", () => {
  it("skips a broken track", () => {
    expect(afterFailure(queue(0), 1)?.index).toBe(1);
  });

  it("gives up at the end, or after several failures in a row", () => {
    expect(afterFailure(queue(2), 1)).toBeNull();
    expect(afterFailure(queue(0, 5), MAX_FAILURES - 1)).not.toBeNull();
    expect(afterFailure(queue(0, 5), MAX_FAILURES)).toBeNull();
  });
});
