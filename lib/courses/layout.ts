export type Point = { x: number; y: number };
export type Circle = Point & { r: number };

const TURN = 2 * Math.PI;
/** Turns a seed evenly, so no two starting points are alike. */
const GOLDEN = TURN * 0.381966;

/** A number from 0 to 1 that is always the same for the same text: the graph must not change between visits. */
export function chance(text: string): number {
  let hash = 2166136261;
  for (const char of text) hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822519);
  return ((hash ^ (hash >>> 13)) >>> 0) / 2 ** 32;
}

/** Closest a file may be to its subject. The middle is a bit low, to leave room for the name. */
const CLEAR = { x: 0, y: 14, r: 72 };
const FILE_GAP = 30;
const LINKED = 60;
/** How hard files push each other away, so they spread all around their subject. */
const SPREAD = 2600;

function push(point: Point, from: Point, least: number) {
  const dx = point.x - from.x;
  const dy = point.y - from.y;
  const distance = Math.hypot(dx, dy) || 0.01;
  if (distance >= least) return null;
  return { x: (dx / distance) * (least - distance), y: (dy / distance) * (least - distance) };
}

/**
 * Files scattered all around their subject at 0,0. Linked files pull each other close,
 * the others push away, and each one has its own favourite distance from the middle.
 */
export function cloud(ids: readonly string[], links: readonly (readonly [number, number])[]): { places: Point[]; radius: number } {
  // The cloud grows with the number of files, so it stays as dense.
  const size = CLEAR.r + 15 * Math.sqrt(ids.length) + 8;
  const far = ids.map((id) => CLEAR.r + 4 + (size - CLEAR.r) * Math.sqrt(chance(id)));
  const turn = TURN * chance(ids.join());
  const places = ids.map((_, i) => ({ x: far[i] * Math.cos(turn + i * GOLDEN), y: far[i] * Math.sin(turn + i * GOLDEN) }));

  const ROUNDS = 260;
  for (let round = 0; round < ROUNDS; round++) {
    // First the shape, then only the spacing.
    const pull = round < ROUNDS - 80 ? 0.1 * (1 - round / ROUNDS) : 0;
    for (const [a, b] of links) {
      const dx = places[b].x - places[a].x;
      const dy = places[b].y - places[a].y;
      const distance = Math.hypot(dx, dy) || 0.01;
      const move = ((distance - LINKED) / distance) * pull * 0.5;
      places[a].x += dx * move;
      places[a].y += dy * move;
      places[b].x -= dx * move;
      places[b].y -= dy * move;
    }
    places.forEach((place, i) => {
      const distance = Math.hypot(place.x, place.y) || 0.01;
      const move = 1 + ((far[i] - distance) / distance) * pull * 2;
      place.x *= move;
      place.y *= move;
      for (const other of places.slice(i + 1)) {
        const dx = place.x - other.x;
        const dy = place.y - other.y;
        const away = (SPREAD * pull) / Math.max(dx * dx + dy * dy, 400);
        const length = Math.hypot(dx, dy) || 0.01;
        place.x += (dx / length) * away;
        place.y += (dy / length) * away;
        other.x -= (dx / length) * away;
        other.y -= (dy / length) * away;
        const apart = push(place, other, FILE_GAP);
        if (!apart) continue;
        place.x += apart.x / 2;
        place.y += apart.y / 2;
        other.x -= apart.x / 2;
        other.y -= apart.y / 2;
      }
      const out = push(place, CLEAR, CLEAR.r);
      if (out) {
        place.x += out.x;
        place.y += out.y;
      }
    });
  }
  return { places, radius: Math.max(CLEAR.r, ...places.map((p) => Math.hypot(p.x, p.y))) + 14 };
}

/** Circles gathered loosely around a middle one at 0,0, without touching. `flat` above 1 makes the group wider than tall. */
export function gather(sizes: readonly { id: string; r: number }[], middle: number, flat: number): Circle[] {
  const step = TURN / sizes.length;
  const ring = Math.max(middle, (sizes.reduce((sum, s) => sum + s.r, 0) / Math.PI) * 1.1);
  const circles = sizes.map(({ id, r }, i) => {
    const angle = -TURN / 4 + step * (i + 0.5 * chance(id));
    const distance = ring * (0.85 + 0.4 * chance(`${id} far`));
    return { x: distance * flat * Math.cos(angle), y: (distance / flat) * Math.sin(angle), r };
  });
  const ROUNDS = 500;
  for (let round = 0; round < ROUNDS; round++) {
    const pull = round < ROUNDS - 150 ? 0.02 : 0;
    circles.forEach((circle, i) => {
      circle.x *= 1 - pull / flat;
      circle.y *= 1 - pull * flat;
      for (const other of circles.slice(i + 1)) {
        const apart = push(circle, other, circle.r + other.r + 6);
        if (!apart) continue;
        circle.x += apart.x / 2;
        circle.y += apart.y / 2;
        other.x -= apart.x / 2;
        other.y -= apart.y / 2;
      }
      const out = push(circle, { x: 0, y: 0 }, circle.r + middle);
      if (out) {
        circle.x += out.x;
        circle.y += out.y;
      }
    });
  }
  return circles;
}
