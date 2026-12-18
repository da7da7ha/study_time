export type StationId = "lofi" | "piano" | "rain" | "forest";
export type Station = { id: StationId; playlistId: string | null };

/**
 * PLACEHOLDER: no station has a real playlist yet, so nothing can play.
 * To add one, use: playlistId: parsePlaylistId("<the YouTube playlist link>")
 * with parsePlaylistId from "@/lib/music/playlist". Names are in the translation files.
 */
export const stations: readonly Station[] = [
  { id: "lofi", playlistId: null },
  { id: "piano", playlistId: null },
  { id: "rain", playlistId: null },
  { id: "forest", playlistId: null },
];
