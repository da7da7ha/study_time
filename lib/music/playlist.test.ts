import { describe, expect, it } from "vitest";
import { parsePlaylistId, stepStation } from "./playlist";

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
