import { stations, type StationId } from "./stations";

export type Licence = { name: string; url: string };
export type Track = {
  id: string;
  title: string;
  artist: string;
  /** In seconds. */
  duration: number;
  image: string | null;
  audio: string;
  /** The track's page on Jamendo. */
  page: string;
  licence: Licence;
};
export type MusicQuery = { text: string } | { station: StationId };
export type SearchError = "badQuery" | "missingKey" | "quota" | "tooMany" | "unavailable";

/** The address holds the client ID: never log it or send it to the browser. */
export function searchUrl(query: MusicQuery, clientId: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    format: "json",
    type: "single albumtrack",
    audioformat: "mp32",
    imagesize: "200",
  });
  let tags = "";
  if ("station" in query) {
    const station = stations[query.station];
    params.set("limit", "100");
    params.set("vocalinstrumental", "instrumental");
    // One track per artist, and no jingles or hour-long mixes.
    params.set("groupby", "artist_id");
    params.set("durationbetween", "90_900");
    if (station.name) params.set("namesearch", station.name);
    tags = `&tags=${station.tags.join("+")}`;
  } else {
    params.set("limit", "20");
    params.set("search", query.text);
  }
  return `https://api.jamendo.com/v3.0/tracks/?${params}${tags}`;
}

/** Null unless it is a Creative Commons licence: such a track must not be played. */
export function licenceOf(value: unknown): Licence | null {
  const parts = typeof value === "string" ? /^https?:\/\/creativecommons\.org\/(licenses|publicdomain)\/([a-z-]+)\/(\d\.\d)\/([a-z]{2}\/)?/.exec(value) : null;
  if (!parts) return null;
  // Older licences can be for one country, as in by/2.5/fr.
  const [, kind, code, version, country = ""] = parts;
  const name = code === "zero" ? "CC0" : kind === "publicdomain" ? "Public Domain" : `CC ${code.toUpperCase()}`;
  return { name: `${name} ${version}`, url: `https://creativecommons.org/${kind}/${code}/${version}/${country}` };
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#039;": "'", "&#39;": "'" };

const textOf = (value: unknown) =>
  typeof value === "string" ? value.replace(/&(amp|lt|gt|quot|#0?39);/g, (code) => ENTITIES[code]).trim() : "";

function jamendoUrl(value: unknown): URL | null {
  if (typeof value !== "string" || !URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === "https:" && /(^|\.)jamendo\.com$/.test(url.hostname) ? url : null;
}

function readTrack(item: Record<string, unknown>): Track | null {
  const id = textOf(item.id);
  const title = textOf(item.name);
  const artist = textOf(item.artist_name);
  const audio = jamendoUrl(item.audio);
  const page = jamendoUrl(item.shareurl);
  const licence = licenceOf(item.license_ccurl);
  if (!id || !title || !artist || !audio || !page || !licence) return null;
  // Names our app to Jamendo. The sound plays without it.
  audio.searchParams.delete("from");
  audio.searchParams.delete("client_id");
  const image = jamendoUrl(item.album_image) && (item.album_image as string);
  return { id, title, artist, duration: Number(item.duration) || 0, image, audio: audio.href, page: page.href, licence };
}

/** Only tracks we may play and credit. One that would show the client ID is dropped. */
export function readTracks(body: unknown, clientId: string, station?: StationId): Track[] {
  const items = (body as { results?: unknown } | null)?.results;
  if (!Array.isArray(items)) return [];
  const wanted = station && stations[station].title;
  const tracks = new Map<string, Track>();
  for (const item of items) {
    const track = item && typeof item === "object" ? readTrack(item) : null;
    if (!track || tracks.has(track.id) || JSON.stringify(track).includes(clientId)) continue;
    if (!wanted || wanted.test(track.title)) tracks.set(track.id, track);
  }
  return [...tracks.values()];
}

/** Why Jamendo said no, or null. It answers most errors with status 200 and its own code. */
export function errorFrom(status: number, body: unknown): SearchError | null {
  const code = (body as { headers?: { code?: unknown } } | null)?.headers?.code;
  if (status === 429 || code === 6) return "quota";
  // Unknown or suspended client ID. For the student, the same as none.
  if (status === 401 || status === 403 || code === 5 || code === 11 || code === 101) return "missingKey";
  return status >= 200 && status < 300 && code === 0 ? null : "unavailable";
}
