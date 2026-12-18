import type { NextRequest } from "next/server";
import { createRateLimit } from "@/lib/rateLimit";
import {
  cleanQuery,
  errorFrom,
  expiryOf,
  MAX_AGE_MS,
  readResults,
  searchUrl,
  type SearchAnswer,
  type SearchError,
} from "@/lib/music/search";

const TIMEOUT_MS = 8000;
const allow = createRateLimit(15, 10 * 60 * 1000);

const statuses: Record<SearchError, number> = { badQuery: 400, tooMany: 429, missingKey: 503, quota: 503, unavailable: 502 };

// The browser must not keep YouTube's data either.
const headers = { "Cache-Control": "no-store" };

function fail(error: SearchError) {
  return Response.json({ error }, { status: statuses[error], headers });
}

/** Vercel sets this header itself. Without a proxy, as on a student's own computer, everyone shares one address. */
function addressOf(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

async function askYouTube(query: string, key: string): Promise<SearchAnswer | SearchError> {
  const ask = (caching: RequestInit) =>
    fetch(searchUrl(query), { ...caching, headers: { "X-Goog-Api-Key": key }, signal: AbortSignal.timeout(TIMEOUT_MS) });

  // Only successful answers are cached.
  let response = await ask({ next: { revalidate: MAX_AGE_MS / 1000 } });
  let expiresAt = expiryOf(response.headers.get("date"), Date.now());
  // The cache may hand out an answer once more after it expires. We never use that one.
  if (response.ok && expiresAt <= Date.now()) {
    response = await ask({ cache: "no-store" });
    expiresAt = Date.now() + MAX_AGE_MS;
  }
  const body: unknown = await response.json().catch(() => null);
  return response.ok ? { results: readResults(body), expiresAt } : errorFrom(response.status, body);
}

export async function GET(request: NextRequest) {
  const query = cleanQuery(request.nextUrl.searchParams.get("q") ?? "");
  if (!query) return fail("badQuery");
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return fail("missingKey");
  if (!allow(addressOf(request), Date.now())) return fail("tooMany");

  try {
    const answer = await askYouTube(query, key);
    return typeof answer === "string" ? fail(answer) : Response.json(answer, { headers });
  } catch {
    return fail("unavailable");
  }
}
