export const MAX_RINGS = 8;

const CORE = 24;
const STEP = 2.5;

/** Sessions that ended on the same local day as `now`. */
export function countToday(sessions: readonly { endedAt: number }[], now: number): number {
  const today = new Date(now).toDateString();
  return sessions.filter((s) => new Date(s.endedAt).toDateString() === today).length;
}

/** Radii for a 100 x 100 drawing: one ring per session, with the bark growing around them. */
export function woodSlice(sessionCount: number): { rings: number[]; bark: number } {
  const count = Math.min(sessionCount, MAX_RINGS);
  const rings = Array.from({ length: count }, (_, i) => CORE + STEP * (i + 1));
  return { rings, bark: CORE + STEP * (count + 1) };
}

/** A closed, slightly uneven circle around 0,0, so the slice looks cut from a tree and its turning shows. */
export function ringPath(radius: number): string {
  const steps = 48;
  const points = Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * 2 * Math.PI;
    const r = radius * (1 + 0.02 * Math.sin(2 * a + 0.6) + 0.008 * Math.sin(5 * a));
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${points.join("L")}Z`;
}
