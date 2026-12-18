import { describe, expect, it } from "vitest";
import { errorFrom, licenceOf, readTracks, searchUrl } from "./search";
import { isStation, STATIONS } from "./stations";

const ID = "secret-id";
const raw = {
  id: "42",
  name: "Rain &amp; Tea",
  duration: 120,
  artist_name: "Ana",
  license_ccurl: "http://creativecommons.org/licenses/by-nc-nd/3.0/",
  album_image: "https://usercontent.jamendo.com?type=album&id=1&width=300",
  audio: "https://prod-1.storage.jamendo.com/?trackid=42&format=mp32&from=token",
  shareurl: "https://www.jamendo.com/track/42",
};
const read = (...tracks: unknown[]) => readTracks({ results: tracks }, ID);

describe("searchUrl", () => {
  it("searches words in titles, artists and tags", () => {
    const url = new URL(searchUrl({ text: "lofi & piano" }, ID));
    expect(url.origin + url.pathname).toBe("https://api.jamendo.com/v3.0/tracks/");
    expect(url.searchParams.get("search")).toBe("lofi & piano");
    expect(url.searchParams.get("client_id")).toBe(ID);
    expect(url.searchParams.get("vocalinstrumental")).toBeNull();
  });

  it("asks for instrumental tracks with every tag of a station", () => {
    for (const station of STATIONS) {
      const url = searchUrl({ station }, ID);
      expect(new URL(url).searchParams.get("vocalinstrumental")).toBe("instrumental");
      expect(url).toMatch(/[?&]tags=\w+/);
      // Jamendo reads an encoded plus as part of the tag.
      expect(url).not.toContain("%2B");
    }
  });

  it("knows its stations only", () => {
    expect(isStation("rain")).toBe(true);
    for (const name of ["", "jazz", "toString", null]) expect(isStation(name)).toBe(false);
  });
});

describe("licenceOf", () => {
  it("names Creative Commons licences", () => {
    expect(licenceOf(raw.license_ccurl)).toEqual({ name: "CC BY-NC-ND 3.0", url: "https://creativecommons.org/licenses/by-nc-nd/3.0/" });
    expect(licenceOf("https://creativecommons.org/publicdomain/zero/1.0/")?.name).toBe("CC0 1.0");
    expect(licenceOf("http://creativecommons.org/licenses/by/2.5/fr/")).toEqual({ name: "CC BY 2.5", url: "https://creativecommons.org/licenses/by/2.5/fr/" });
  });

  it("refuses anything else", () => {
    for (const url of ["", undefined, null, 3, "https://example.com/licenses/by/3.0/", "http://creativecommons.org/"]) expect(licenceOf(url)).toBeNull();
  });
});

describe("readTracks", () => {
  it("keeps what is shown and played, without Jamendo's app token", () => {
    expect(read(raw)).toEqual([
      {
        id: "42",
        title: "Rain & Tea",
        artist: "Ana",
        duration: 120,
        image: raw.album_image,
        audio: "https://prod-1.storage.jamendo.com/?trackid=42&format=mp32",
        page: raw.shareurl,
        licence: { name: "CC BY-NC-ND 3.0", url: "https://creativecommons.org/licenses/by-nc-nd/3.0/" },
      },
    ]);
  });

  it("drops tracks without a licence, sound, page, title or artist", () => {
    for (const key of ["license_ccurl", "audio", "shareurl", "name", "artist_name"]) expect(read({ ...raw, [key]: "" }), key).toEqual([]);
    expect(read({ ...raw, audio: "https://evil.com/a.mp3" })).toEqual([]);
    expect(read({ ...raw, audio: "https://notjamendo.com/a.mp3" })).toEqual([]);
    expect(read({ ...raw, shareurl: "javascript:alert(1)" })).toEqual([]);
  });

  it("never lets the client ID out", () => {
    const tracks = read({ ...raw, audio: `${raw.audio}&client_id=${ID}` }, { ...raw, id: "43", shareurl: `${raw.shareurl}?x=${ID}` });
    expect(tracks).toHaveLength(1);
    expect(JSON.stringify(tracks)).not.toContain(ID);
  });

  it("goes on without a picture, and lists a track once", () => {
    expect(read({ ...raw, album_image: "" }, raw)).toMatchObject([{ image: null }]);
  });

  it("gives nothing for a strange answer", () => {
    for (const body of [null, {}, { results: "x" }, { results: [null, 1] }]) expect(readTracks(body, ID)).toEqual([]);
  });

  it("keeps rain out of brains, trains and rainbows", () => {
    const names = ["Rain", "Rainy Night", "Soft Raindrops", "Brain hurricane", "Rainbow", "Train"];
    const tracks = readTracks({ results: names.map((name, i) => ({ ...raw, id: String(i), name })) }, ID, "rain");
    expect(tracks.map((t) => t.title)).toEqual(["Rain", "Rainy Night", "Soft Raindrops"]);
  });
});

describe("errorFrom", () => {
  const body = (code: number) => ({ headers: { code } });

  it("reads Jamendo's own codes, which come with status 200", () => {
    expect(errorFrom(200, body(0))).toBeNull();
    expect(errorFrom(200, body(6))).toBe("quota");
    for (const code of [5, 11, 101]) expect(errorFrom(200, body(code))).toBe("missingKey");
    expect(errorFrom(200, body(1))).toBe("unavailable");
  });

  it("reads HTTP errors and strange answers", () => {
    expect(errorFrom(429, null)).toBe("quota");
    expect(errorFrom(403, null)).toBe("missingKey");
    expect(errorFrom(500, body(0))).toBe("unavailable");
    expect(errorFrom(200, null)).toBe("unavailable");
  });
});
