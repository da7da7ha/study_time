import type { Completion } from "@/lib/timer/engine";

type Point = [x: number, y: number];

const LATE_MS = 1500;

/** Only a focus session that just ended while the student was looking gets the page fold. */
export function shouldFold(
  done: Completion,
  { now, hidden, reducedMotion }: { now: number; hidden: boolean; reducedMotion: boolean },
): boolean {
  return done.mode === "focus" && !hidden && !reducedMotion && now - done.endedAt < LATE_MS;
}

/** How far the crease travels to turn the whole page over. */
export function foldLength(width: number, height: number): number {
  return (width + height) / Math.SQRT2;
}

/**
 * The back of the sheet when the bottom left corner is lifted along a 45 degree crease,
 * `distance` px from that corner: the lifted part of the page, mirrored across the crease.
 */
export function flapPoints(width: number, height: number, distance: number): Point[] {
  if (distance <= 0) return [];
  const along = ([x, y]: Point) => (x + height - y) / Math.SQRT2;
  const page: Point[] = [[0, height], [0, 0], [width, 0], [width, height]];

  const lifted = page.flatMap((from, i): Point[] => {
    const to = page[(i + 1) % page.length];
    const a = along(from);
    const b = along(to);
    const kept: Point[] = a <= distance ? [from] : [];
    if (a < distance !== b < distance && a !== distance && b !== distance) {
      const t = (distance - a) / (b - a);
      kept.push([from[0] + t * (to[0] - from[0]), from[1] + t * (to[1] - from[1])]);
    }
    return kept;
  });

  return lifted.map((p): Point => {
    const shift = Math.SQRT2 * (distance - along(p));
    return [p[0] + shift, p[1] - shift];
  });
}
