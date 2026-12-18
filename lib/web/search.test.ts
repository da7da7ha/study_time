import { describe, expect, it } from "vitest";
import { errorFrom, readResults, searchBody } from "./search";

describe("searchBody", () => {
  it("asks for a basic search, the one that costs a single credit", () => {
    expect(searchBody("arbre avl")).toMatchObject({ query: "arbre avl", search_depth: "basic", include_answer: false });
  });
});

describe("readResults", () => {
  const item = (url: unknown, title: unknown = "Title") => ({ url, title, content: "  Some \n text ", score: 0.9 });

  it("keeps title, address, site name and a one-line extract", () => {
    expect(readResults({ results: [item("https://www.example.com/a?b=1")] })).toEqual([
      { url: "https://www.example.com/a?b=1", title: "Title", site: "example.com", extract: "Some text" },
    ]);
  });

  it("shortens long extracts", () => {
    const [r] = readResults({ results: [{ ...item("https://a.com"), content: "word ".repeat(200) }] });
    expect(r.extract.length).toBeLessThanOrEqual(241);
    expect(r.extract.endsWith("…")).toBe(true);
  });

  it("removes the Markdown marks Tavily leaves in extracts, but keeps C#", () => {
    const [r] = readResults({ results: [{ ...item("https://a.com"), content: "# Arbre ## AVL | a | --- | C# **gras**" }] });
    expect(r.extract).toBe("Arbre AVL a C# gras");
  });

  it("drops addresses that are not web pages, broken entries and repeats", () => {
    const results = [item("javascript:alert(1)"), item("nope"), item(3), null, item("https://a.com"), item("https://a.com")];
    expect(readResults({ results })).toHaveLength(1);
    expect(readResults(null)).toEqual([]);
    expect(readResults({ results: "x" })).toEqual([]);
  });

  it("uses the site name when there is no title", () => {
    expect(readResults({ results: [item("https://a.com", "")] })[0].title).toBe("a.com");
  });
});

describe("errorFrom", () => {
  it("tells a refused key, used up credits, too many calls and the rest apart", () => {
    expect([401, 403, 432, 433, 429, 500, 400].map(errorFrom)).toEqual([
      "missingKey", "missingKey", "quota", "quota", "tooMany", "unavailable", "unavailable",
    ]);
  });
});
