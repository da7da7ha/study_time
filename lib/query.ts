export const MAX_QUERY = 100;

/** The same words always give the same text, so a repeated search is answered from the cache. */
export function cleanQuery(text: string, max = MAX_QUERY): string | null {
  const query = text.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
  return query.length >= 2 && query.length <= max ? query : null;
}
