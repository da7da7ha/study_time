import { describe, expect, it } from "vitest";
import { parseBlocks, parseInline } from "./markdown";

describe("parseBlocks", () => {
  it("splits paragraphs, titles, lists and code", () => {
    expect(parseBlocks("Hi\nthere\n\n## Title\n- a\n- b\n\n1. x\n2. y\n```js\nlet a = 1;\n\n- no\n```\nEnd")).toEqual([
      { kind: "text", text: "Hi\nthere" },
      { kind: "title", text: "Title" },
      { kind: "list", ordered: false, start: 1, items: ["a", "b"] },
      { kind: "list", ordered: true, start: 1, items: ["x", "y"] },
      { kind: "code", text: "let a = 1;\n\n- no" },
      { kind: "text", text: "End" },
    ]);
  });

  it("shows a code block that is still being written", () => {
    expect(parseBlocks("```\nint main")).toEqual([{ kind: "code", text: "int main" }]);
  });

  it("keeps numbering when code sits between two steps, and joins indented lines to their item", () => {
    expect(parseBlocks("1. a\n   more\n```\nx\n```\n2. b")).toEqual([
      { kind: "list", ordered: true, start: 1, items: ["a\nmore"] },
      { kind: "code", text: "x" },
      { kind: "list", ordered: true, start: 2, items: ["b"] },
    ]);
  });
});

describe("parseInline", () => {
  it("finds bold and code, and leaves the rest alone", () => {
    expect(parseInline("a **b** `c**d**` 2 * 3 ** 4")).toEqual([
      { kind: "plain", text: "a " },
      { kind: "bold", text: "b" },
      { kind: "plain", text: " " },
      { kind: "code", text: "c**d**" },
      { kind: "plain", text: " 2 * 3 ** 4" },
    ]);
  });
});
