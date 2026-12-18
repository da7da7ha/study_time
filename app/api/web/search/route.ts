import type { NextRequest } from "next/server";
import { cleanQuery } from "@/lib/query";
import { addressOf, createRateLimit } from "@/lib/rateLimit";
import { errorFrom, MAX_WEB_QUERY, readResults, searchBody, type WebError } from "@/lib/web/search";

const TIMEOUT_MS = 12_000;
const CACHE_SECONDS = 24 * 60 * 60;
const allow = createRateLimit(15, 10 * 60 * 1000);

const statuses: Record<WebError, number> = { badQuery: 400, tooMany: 429, missingKey: 503, quota: 503, unavailable: 502 };

function fail(error: WebError) {
  return Response.json({ error }, { status: statuses[error], headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest) {
  const query = cleanQuery(request.nextUrl.searchParams.get("q") ?? "", MAX_WEB_QUERY);
  if (!query) return fail("badQuery");
  const key = process.env.TAVILY_API_KEY;
  if (!key) return fail("missingKey");
  if (!allow(addressOf(request), Date.now())) return fail("tooMany");

  try {
    // A repeated search is answered from Next's cache and costs no credit. Only successful answers are cached.
    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(searchBody(query)),
      next: { revalidate: CACHE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return fail(errorFrom(response.status));
    return Response.json({ results: readResults(await response.json()) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("unavailable");
  }
}
