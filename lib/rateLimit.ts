/**
 * Allows `max` calls per address in any `windowMs`. Kept in memory: on a host that runs
 * several copies of the server, each copy counts on its own.
 */
export function createRateLimit(max: number, windowMs: number) {
  const calls = new Map<string, number[]>();

  function allow(address: string, now: number): boolean {
    for (const [key, times] of calls) {
      const recent = times.filter((time) => now - time < windowMs);
      if (recent.length > 0) calls.set(key, recent);
      else calls.delete(key);
    }
    const times = calls.get(address) ?? [];
    if (times.length >= max) return false;
    calls.set(address, [...times, now]);
    return true;
  }

  return Object.assign(allow, { size: () => calls.size });
}

/** Vercel sets this header itself. Without a proxy, as on a student's own computer, everyone shares one address. */
export function addressOf(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
