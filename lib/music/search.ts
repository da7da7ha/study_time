/** YouTube data is never shown or kept by us for longer than this. */
export const MAX_AGE_MS = 24 * 60 * 60 * 1000;
export const MAX_QUERY = 100;

export type SearchResult = { id: string; title: string; channel: string; thumbnail: string | null };
export type SearchError = "badQuery" | "missingKey" | "quota" | "tooMany" | "unavailable";
export type SearchAnswer = { results: SearchResult[]; expiresAt: number };

/** The same words always give the same text, so a repeated search is answered from the cache. */
export function cleanQuery(text: string): string | null {
  const query = text.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
  return query.length >= 2 && query.length <= MAX_QUERY ? query : null;
}

/** The key is not part of the address, so it cannot end up in a log. */
export function searchUrl(query: string): string {
  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    videoEmbeddable: "true",
    videoSyndicated: "true",
    maxResults: "10",
    fields: "items(id/videoId,snippet(title,channelTitle,thumbnails/default/url))",
    q: query,
  });
  return `https://www.googleapis.com/youtube/v3/search?${params}`;
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

function decode(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39);/g, (code) => ENTITIES[code]);
}

type Item = {
  id?: { videoId?: unknown };
  snippet?: { title?: string; channelTitle?: string; thumbnails?: { default?: { url?: string } } };
} | null;

export function readResults(body: unknown): SearchResult[] {
  const items = (body as { items?: Item[] } | null)?.items ?? [];
  const results = new Map<string, SearchResult>();
  for (const item of items) {
    const id = item?.id?.videoId;
    if (typeof id !== "string" || !/^[\w-]{11}$/.test(id) || results.has(id)) continue;
    const thumbnail = item?.snippet?.thumbnails?.default?.url ?? "";
    results.set(id, {
      id,
      title: decode(item?.snippet?.title ?? ""),
      channel: decode(item?.snippet?.channelTitle ?? ""),
      thumbnail: thumbnail.startsWith("https://i.ytimg.com/") ? thumbnail : null,
    });
  }
  return [...results.values()];
}

/** Why YouTube said no. A key it refuses is, for the student, the same as no key. */
export function errorFrom(status: number, body: unknown): SearchError {
  const error = (body as { error?: { errors?: { reason?: string }[]; details?: { reason?: string }[] } } | null)?.error;
  const reasons = [...(error?.errors ?? []), ...(error?.details ?? [])].map((e) => e.reason ?? "");
  if (status === 429 || reasons.some((r) => /quota|limitExceeded/i.test(r))) return "quota";
  if (status === 401 || status === 403 || reasons.some((r) => /API_KEY|keyInvalid/.test(r))) return "missingKey";
  return "unavailable";
}

/** When an answer gets too old to use, from its Date header. */
export function expiryOf(dateHeader: string | null, now: number): number {
  const answeredAt = Date.parse(dateHeader ?? "");
  return Number.isNaN(answeredAt) ? 0 : Math.min(answeredAt, now) + MAX_AGE_MS;
}
