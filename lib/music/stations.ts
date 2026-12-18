export const STATIONS = ["lofi", "piano", "rain", "forest", "ambient"] as const;
export type StationId = (typeof STATIONS)[number];

type Station = {
  tags: readonly string[];
  /** A word the title must contain, for themes with too few tagged tracks. */
  name?: string;
  /** Jamendo also finds the word inside others: "rain" gives "Brain" and "Rainbow". */
  title?: RegExp;
};

/** Chosen by trying them in December 2026: the tag "rain" alone has 6 tracks, "forest" 22. */
export const stations: Record<StationId, Station> = {
  lofi: { tags: ["lofi", "calm"] },
  piano: { tags: ["piano", "neoclassical"] },
  rain: { tags: ["ambient"], name: "rain", title: /\brain(?!bow)/i },
  forest: { tags: ["ambient"], name: "forest" },
  ambient: { tags: ["ambient", "peaceful"] },
};

export function isStation(value: unknown): value is StationId {
  return STATIONS.some((id) => id === value);
}
