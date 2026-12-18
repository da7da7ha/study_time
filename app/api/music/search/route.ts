import { unstable_cache } from "next/cache";
import type { NextRequest } from "next/server";
import { errorFrom, readTracks, searchUrl, type MusicQuery, type SearchError } from "@/lib/music/search";
import { isStation } from "@/lib/music/stations";
import { cleanQuery } from "@/lib/query";
import { addressOf, createRateLimit } from "@/lib/rateLimit";

const TIMEOUT_MS = 8000;
const CACHE_SECONDS = 24 * 60 * 60;
const allow = createRateLimit(15, 10 * 60 * 1000);

const statuses: Record<SearchError, number> = { badQuery: 400, tooMany: 429, missingKey: 503, quota: 503, unavailable: 502 };

class Refused extends Error {
  constructor(readonly reason: SearchError) {
    super(reason);
  }
}

// An error is thrown, not returned, because only returned values are cached.
// The client ID is read inside, so it is not part of the cache key.
const ask = unstable_cache(
  async (query: MusicQuery) => {
    const clientId = process.env.JAMENDO_CLIENT_ID;
    if (!clientId) throw new Refused("missingKey");
    const response = await fetch(searchUrl(query, clientId), { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    const body: unknown = await response.json().catch(() => null);
    const error = errorFrom(response.status, body);
    if (error) throw new Refused(error);
    return readTracks(body, clientId, "station" in query ? query.station : undefined);
  },
  ["jamendo"],
  { revalidate: CACHE_SECONDS },
);

function fail(error: SearchError) {
  return Response.json({ error }, { status: statuses[error], headers: { "Cache-Control": "no-store" } });
}

function queryOf(params: URLSearchParams): MusicQuery | null {
  const station = params.get("station");
  if (station !== null) return isStation(station) ? { station } : null;
  const text = cleanQuery(params.get("q") ?? "");
  return text ? { text } : null;
}

export async function GET(request: NextRequest) {
  const query = queryOf(request.nextUrl.searchParams);
  if (!query) return fail("badQuery");
  if (!process.env.JAMENDO_CLIENT_ID) return fail("missingKey");
  if (!allow(addressOf(request), Date.now())) return fail("tooMany");

  try {
    return Response.json({ tracks: await ask(query) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return fail(error instanceof Refused ? error.reason : "unavailable");
  }
}
