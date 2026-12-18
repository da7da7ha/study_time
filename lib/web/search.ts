/** Error messages and questions are longer than song titles. */
export const MAX_WEB_QUERY = 200;
const MAX_EXTRACT = 240;

export type WebResult = { url: string; title: string; site: string; extract: string };
export type WebError = "badQuery" | "missingKey" | "quota" | "tooMany" | "unavailable";

export function searchBody(query: string) {
  return { query, search_depth: "basic", max_results: 8, include_answer: false, include_raw_content: false, include_images: false };
}

const text = (value: unknown) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "");

export function readResults(body: unknown): WebResult[] {
  const items = (body as { results?: unknown } | null)?.results;
  const results = new Map<string, WebResult>();
  for (const item of Array.isArray(items) ? items : []) {
    const address = item?.url;
    if (typeof address !== "string" || !URL.canParse(address)) continue;
    const url = new URL(address);
    if (!/^https?:$/.test(url.protocol)) continue;
    const site = url.hostname.replace(/^www\./, "");
    const extract = text(text(item.content).replace(/(^|\s)(#{1,6}|\||[-|:]{3,})(?=\s|$)|\*\*/g, "$1"));
    results.set(address, {
      url: address,
      title: text(item.title) || site,
      site,
      extract: extract.length > MAX_EXTRACT ? `${extract.slice(0, MAX_EXTRACT).trimEnd()}…` : extract,
    });
  }
  return [...results.values()];
}

/** Why Tavily said no. 432 and 433 mean the plan's credits are used up. */
export function errorFrom(status: number): WebError {
  if (status === 401 || status === 403) return "missingKey";
  if (status === 432 || status === 433) return "quota";
  return status === 429 ? "tooMany" : "unavailable";
}
