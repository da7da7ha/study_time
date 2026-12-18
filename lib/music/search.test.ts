import { describe, expect, it } from "vitest";
import { cleanQuery, errorFrom, expiryOf, readResults, searchUrl } from "./search";

const HOUR = 3_600_000;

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
  });
});

describe("searchUrl", () => {
  it("asks for 10 embeddable videos and holds no key", () => {
    const url = new URL(searchUrl("pluie & piano"));
    expect(url.origin + url.pathname).toBe("https://www.googleapis.com/youtube/v3/search");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      q: "pluie & piano", type: "video", videoEmbeddable: "true", videoSyndicated: "true", maxResults: "10", part: "snippet",
    });
    expect(url.searchParams.has("key")).toBe(false);
  });
});

describe("readResults", () => {
  const item = (videoId: unknown, title = "Title", url = "https://i.ytimg.com/vi/abcdefghijk/default.jpg") => ({
    id: { videoId }, snippet: { title, channelTitle: "Channel", thumbnails: { default: { url } } },
  });

  it("keeps id, title, channel and thumbnail only", () => {
    expect(readResults({ items: [{ ...item("abcdefghijk"), etag: "x" }] })).toEqual([
      { id: "abcdefghijk", title: "Title", channel: "Channel", thumbnail: "https://i.ytimg.com/vi/abcdefghijk/default.jpg" },
    ]);
  });

  it("decodes the HTML codes YouTube puts in titles, once", () => {
    const [r] = readResults({ items: [item("abcdefghijk", "Rock &amp; Roll &#39;n&quot; &lt;b&gt; &amp;lt;")] });
    expect(r.title).toBe(`Rock & Roll 'n" <b> &lt;`);
  });

  it("drops broken entries, repeats and thumbnails from elsewhere", () => {
    expect(readResults({ items: [item(undefined), item("bad id"), null, item("abcdefghijk"), item("abcdefghijk")] })).toHaveLength(1);
    expect(readResults({ items: [item("abcdefghijk", "T", "https://evil.test/a.jpg")] })[0].thumbnail).toBeNull();
    expect(readResults({})).toEqual([]);
    expect(readResults(null)).toEqual([]);
  });
});

describe("errorFrom", () => {
  const body = (reason: string) => ({ error: { errors: [{ reason }] } });

  it("recognises a used up quota", () => {
    for (const reason of ["quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded"]) expect(errorFrom(403, body(reason))).toBe("quota");
    expect(errorFrom(429, null)).toBe("quota");
  });

  it("treats a refused key like a missing one", () => {
    expect(errorFrom(403, body("accessNotConfigured"))).toBe("missingKey");
    expect(errorFrom(403, body("forbidden"))).toBe("missingKey");
    expect(errorFrom(400, { error: { details: [{ reason: "API_KEY_INVALID" }] } })).toBe("missingKey");
  });

  it("calls everything else unavailable", () => {
    expect(errorFrom(500, null)).toBe("unavailable");
    expect(errorFrom(400, body("badRequest"))).toBe("unavailable");
  });
});

describe("expiryOf", () => {
  const now = Date.parse("2026-12-18T12:00:00Z");

  it("is 24 hours after YouTube answered", () => {
    expect(expiryOf("Fri, 18 Dec 2026 10:00:00 GMT", now)).toBe(now + 22 * HOUR);
  });

  it("is already over for an old answer or one without a date", () => {
    expect(expiryOf("Thu, 17 Dec 2026 11:59:00 GMT", now)).toBeLessThanOrEqual(now);
    expect(expiryOf(null, now)).toBeLessThanOrEqual(now);
    expect(expiryOf("junk", now)).toBeLessThanOrEqual(now);
  });

  it("never goes past 24 hours when YouTube's clock is ahead", () => {
    expect(expiryOf("Fri, 18 Dec 2026 13:00:00 GMT", now)).toBe(now + 24 * HOUR);
  });
});
