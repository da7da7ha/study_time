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
