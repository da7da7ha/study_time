const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"]);

// Public playlists only. Personal lists (WL, LL) and mixes (RD) cannot be embedded.
const PLAYLIST_ID = /^(PL|UU|FL|OLAK5uy_)[\w-]{10,}$/;

/** Reads the playlist id from a YouTube link, or returns null when there is none we can play. */
export function parsePlaylistId(link: string): string | null {
  const text = link.trim();
  if (PLAYLIST_ID.test(text)) return text;
  if (!URL.canParse(text)) return null;
  const url = new URL(text);
  if (!HOSTS.has(url.hostname)) return null;
  const id = url.searchParams.get("list") ?? "";
  return PLAYLIST_ID.test(id) ? id : null;
}

type StationLike = { id: string; playlistId: string | null };

/** The next (1) or previous (-1) station, passing over those without a link while any station has one. */
export function stepStation<T extends StationLike>(stations: readonly T[], currentId: string | null, by: 1 | -1): T | null {
  const anyReady = stations.some((s) => s.playlistId !== null);
  const current = stations.findIndex((s) => s.id === currentId);
  let index = current === -1 && by === -1 ? stations.length : current;
  for (let i = 0; i < stations.length; i++) {
    index = (index + by + stations.length) % stations.length;
    if (!anyReady || stations[index].playlistId !== null) return stations[index];
  }
  return null;
}

const VIDEO_ID = /^[\w-]{11}$/;

export type Input = { kind: "playlist" | "video"; id: string } | { kind: "badLink" } | { kind: "search" };

/** What was typed in the radio's field: a YouTube link to play, a link we cannot play, or words to search. */
export function readInput(text: string): Input {
  const typed = text.trim();
  const playlistId = parsePlaylistId(typed);
  if (playlistId) return { kind: "playlist", id: playlistId };

  // "youtu.be/..." without https:// is a link too; "AC/DC" and "node.js" are not.
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(typed);
  const isLink = hasScheme || /^([a-z\d-]+\.)+[a-z]{2,}\/\S*$/i.test(typed);
  if (!isLink) return { kind: "search" };

  const link = hasScheme ? typed : `https://${typed}`;
  if (!URL.canParse(link)) return { kind: "badLink" };
  const url = new URL(link);
  if (!/^https?:$/.test(url.protocol) || !HOSTS.has(url.hostname)) return { kind: "badLink" };
  const list = parsePlaylistId(link);
  if (list) return { kind: "playlist", id: list };

  const [first, second] = url.pathname.split("/").filter(Boolean);
  const id =
    url.hostname === "youtu.be"
      ? first
      : ["shorts", "live", "embed"].includes(first)
        ? second
        : url.searchParams.get("v");
  return id && VIDEO_ID.test(id) ? { kind: "video", id } : { kind: "badLink" };
}

/** The next (1) or previous (-1) place in a list that starts again at the end. */
export function stepIndex(length: number, index: number, by: 1 | -1): number {
  return (index + by + length) % length;
}
