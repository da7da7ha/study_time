import { describe, expect, it } from "vitest";
import { parsePlaylistId, readInput, stepIndex, stepStation } from "./playlist";

// Made-up ids, only shaped like real ones.
const ID = "PLtest_test-test0000";

describe("parsePlaylistId", () => {
  it("reads the id from the usual YouTube links", () => {
    for (const link of [
      `https://www.youtube.com/playlist?list=${ID}`,
      `https://youtube.com/watch?v=abcdefghijk&list=${ID}&index=2`,
      `https://m.youtube.com/playlist?list=${ID}`,
      `https://music.youtube.com/playlist?list=${ID}&si=share`,
      `https://youtu.be/abcdefghijk?list=${ID}`,
      `  https://www.youtube.com/playlist?list=${ID}  `,
    ]) {
      expect(parsePlaylistId(link)).toBe(ID);
    }
  });

  it("accepts a bare id", () => {
    expect(parsePlaylistId(ID)).toBe(ID);
  });

  it("refuses links without a playlist, other sites and junk", () => {
    for (const link of [
      "",
      "hello",
      "https://www.youtube.com/watch?v=abcdefghijk",
      `https://example.com/playlist?list=${ID}`,
      `https://youtube.com.evil.test/playlist?list=${ID}`,
      `javascript:alert(1)//youtube.com?list=${ID}`,
      `https://www.youtube.com/playlist?list=${ID}"><script>`,
    ]) {
      expect(parsePlaylistId(link)).toBeNull();
    }
  });

  it("refuses personal lists and mixes, which cannot be embedded", () => {
    expect(parsePlaylistId("https://www.youtube.com/playlist?list=WL")).toBeNull();
    expect(parsePlaylistId("https://www.youtube.com/watch?v=abcdefghijk&list=RDabcdefghijk")).toBeNull();
  });
});

describe("stepStation", () => {
  const s = (id: string, playlistId: string | null) => ({ id, playlistId });

  it("moves both ways and wraps around", () => {
    const list = [s("a", ID), s("b", ID), s("c", ID)];
    expect(stepStation(list, "a", 1)?.id).toBe("b");
    expect(stepStation(list, "c", 1)?.id).toBe("a");
    expect(stepStation(list, "a", -1)?.id).toBe("c");
  });

  it("passes over stations that have no link yet", () => {
    const list = [s("a", ID), s("b", null), s("c", ID)];
    expect(stepStation(list, "a", 1)?.id).toBe("c");
    expect(stepStation(list, "b", -1)?.id).toBe("a");
  });

  it("still moves when no station has a link", () => {
    const list = [s("a", null), s("b", null)];
    expect(stepStation(list, "a", 1)?.id).toBe("b");
  });

  it("starts at the first or last station when none is picked", () => {
    const list = [s("a", ID), s("b", ID)];
    expect(stepStation(list, null, 1)?.id).toBe("a");
    expect(stepStation(list, null, -1)?.id).toBe("b");
    expect(stepStation([], null, 1)).toBeNull();
  });
});

describe("readInput", () => {
  const video = { kind: "video", id: "abcdefghijk" };

  it("plays a pasted video link, whatever its form", () => {
    for (const link of [
      "https://www.youtube.com/watch?v=abcdefghijk",
      "https://m.youtube.com/watch?app=desktop&v=abcdefghijk&t=30s",
      "https://music.youtube.com/watch?v=abcdefghijk",
      " https://youtu.be/abcdefghijk?si=share ",
      "youtu.be/abcdefghijk",
      "www.youtube.com/watch?v=abcdefghijk",
      "https://www.youtube.com/shorts/abcdefghijk",
      "https://www.youtube.com/live/abcdefghijk?feature=share",
      "https://www.youtube.com/embed/abcdefghijk",
    ]) {
      expect(readInput(link), link).toEqual(video);
    }
  });

  it("plays the whole playlist when the link has one, or the video when the list cannot be embedded", () => {
    expect(readInput(`https://www.youtube.com/watch?v=abcdefghijk&list=${ID}`)).toEqual({ kind: "playlist", id: ID });
    expect(readInput("https://www.youtube.com/watch?v=abcdefghijk&list=RDabcdefghijk")).toEqual(video);
  });

  it("never searches for a link it cannot play", () => {
    for (const link of [
      "https://example.com/watch?v=abcdefghijk",
      "https://youtube.com.evil.test/watch?v=abcdefghijk",
      "https://www.youtube.com/",
      "https://www.youtube.com/watch?v=short",
      "open.spotify.com/track/123",
      "javascript://youtu.be/abcdefghijk",
    ]) {
      expect(readInput(link), link).toEqual({ kind: "badLink" });
    }
  });

  it("searches for anything else", () => {
    for (const text of ["lofi piano", "lo-fi", "AC/DC", "mr. robot", "node.js"]) {
      expect(readInput(text), text).toEqual({ kind: "search" });
    }
  });
});

describe("stepIndex", () => {
  it("goes both ways and starts again after the last", () => {
    expect(stepIndex(3, 0, 1)).toBe(1);
    expect(stepIndex(3, 2, 1)).toBe(0);
    expect(stepIndex(3, 0, -1)).toBe(2);
    expect(stepIndex(1, 0, 1)).toBe(0);
  });
});
