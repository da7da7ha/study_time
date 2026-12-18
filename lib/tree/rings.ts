/** More rings than this would be too thin to see; the count is still given as text. */
export const MAX_RINGS = 20;

// In a 100 x 100 drawing. The center stays empty for the digits.
const CENTER = 33.5;
const SPACE = 10.5;
const ROOMY_RINGS = 6;

export const SLICE_PICTURE = 27;
export const SLICE_BARK = 47;

/** Sessions that ended on the same local day as `now`. */
export function countToday(sessions: readonly { endedAt: number }[], now: number): number {
  const today = new Date(now).toDateString();
  return sessions.filter((s) => new Date(s.endedAt).toDateString() === today).length;
}

export type TreeLayout = { rings: number[]; active: number | null; bark: number; width: number };

/** Radii of the finished rings, of the ring being drawn during focus, and of the bark around them. */
export function treeLayout(finished: number, growing: boolean): TreeLayout {
  const total = Math.min(finished + (growing ? 1 : 0), MAX_RINGS);
  const step = SPACE / Math.max(total, ROOMY_RINGS);
  const radii = Array.from({ length: total }, (_, i) => CENTER + step * (i + 0.5));
  const active = growing ? (radii.pop() ?? null) : null;
  return { rings: radii, active, bark: CENTER + step * total + 0.8, width: step * 0.6 };
}

/** Radii of the radio's wood slice, in a 100 x 100 drawing: one ring per finished session, around the album picture. */
export function sliceRings(finished: number): number[] {
  const total = Math.min(finished, MAX_RINGS);
  const gap = (SLICE_BARK - SLICE_PICTURE) / (Math.max(total, ROOMY_RINGS) + 1);
  return Array.from({ length: total }, (_, i) => SLICE_PICTURE + gap * (i + 1));
}

/** A closed, slightly uneven circle around 0,0, so the slice looks cut from a tree. */
export function ringPath(radius: number): string {
  const steps = 144;
  const points = Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * 2 * Math.PI;
    const r = radius * (1 + 0.02 * Math.sin(2 * a + 0.6) + 0.008 * Math.sin(5 * a));
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${points.join("L")}Z`;
}
