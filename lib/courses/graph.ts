import { bySemester, type CourseFile, type Subject } from "./catalog";

type Place = { id: string; x: number; y: number; /** Index of the dot it is joined to. */ parent: number | null };
export type GraphNode = Place &
  (
    | { kind: "semester"; semester: number | null; subjects: Subject[] }
    | { kind: "subject"; subject: Subject }
    | { kind: "file"; subject: Subject; file: CourseFile }
  );
/** A tree: each dot has at most one parent, and parents come before their children. */
export type Graph = GraphNode[];

export type Point = { x: number; y: number };
export type View = Point & { k: number };
export type Bounds = { left: number; right: number; top: number; bottom: number };

const TURN = 2 * Math.PI;

// Files sit on rings around their subject. The first ring leaves room for the star and its name.
const FIRST_RING = 86;
const RING_GAP = 24;
const FILE_GAP = 20;

function filePlaces(count: number): { places: Point[]; radius: number } {
  const places: Point[] = [];
  let radius = FIRST_RING;
  for (let ring = 0; places.length < count; ring++) {
    radius = FIRST_RING + ring * RING_GAP;
    const here = Math.min(count - places.length, Math.floor((TURN * radius) / FILE_GAP));
    for (let i = 0; i < here; i++) {
      const angle = TURN * (i / here) + ring * 0.6 - TURN / 8;
      // Slightly uneven, so it looks less like a clock.
      const r = radius + (((i * 7) % 5) - 2) * 1.5;
      places.push({ x: r * Math.cos(angle), y: r * Math.sin(angle) });
    }
  }
  return { places, radius: radius + 14 };
}

/** Circles of the given sizes placed side by side around a center, without touching. */
function around(sizes: number[]): { angles: number[]; radius: number } {
  const pairs = sizes.map((size, i) => size + sizes[(i + 1) % sizes.length]);
  const turns = (radius: number) => pairs.map((pair) => 2 * Math.asin(Math.min(1, pair / (2 * radius))));
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  let radius = Math.max(...sizes) + 60;
  if (sizes.length > 1) while (sum(turns(radius)) > TURN) radius += 5;
  const steps = turns(radius);
  const stretch = TURN / sum(steps);
  let angle = -TURN / 4;
  return { radius, angles: steps.map((step) => (angle += step * stretch) - step * stretch) };
}

/** Semester, then its subjects, then their files. `wide` puts the semesters side by side. */
export function buildGraph(subjects: readonly Subject[], wide: boolean): Graph {
  const graph: Graph = [];
  let edge = 0;
  for (const group of bySemester(subjects)) {
    const files = group.subjects.map((s) => filePlaces(s.files.length));
    const { angles, radius } = around(files.map((f) => f.radius));
    const reach = radius + Math.max(...files.map((f) => f.radius));
    const along = edge + reach;
    edge += 2 * reach;
    const center = { x: wide ? along : 0, y: wide ? 0 : along };
    const semesterAt = graph.length;
    graph.push({
      kind: "semester",
      id: `semester-${group.semester ?? "all"}`,
      ...center,
      parent: semesterAt ? 0 : null,
      semester: group.semester,
      subjects: group.subjects,
    });
    group.subjects.forEach((subject, i) => {
      const x = center.x + radius * Math.cos(angles[i]);
      const y = center.y + radius * Math.sin(angles[i]);
      const subjectAt = graph.length;
      graph.push({ kind: "subject", id: subject.id, x, y, parent: semesterAt, subject });
      subject.files.forEach((file, j) => {
        const place = files[i].places[j];
        graph.push({ kind: "file", id: file.id, x: x + place.x, y: y + place.y, parent: subjectAt, subject, file });
      });
    });
  }
  return graph;
}

export function neighbours(graph: Graph, at: number): Set<number> {
  const near = new Set([at]);
  graph.forEach((node, i) => {
    if (node.parent === at) near.add(i);
    if (i === at && node.parent !== null) near.add(node.parent);
  });
  return near;
}

/** How much of its parent's move a dot follows. */
const FOLLOW = { file: 0.85, subject: 0.35, semester: 0.15 };
/** How much a dragged dot pulls its parent. */
const PULL = 0.12;
const STIFFNESS = 30;
const DAMPING = 7;
const STEP = 1 / 60;

/** Every dot hangs on a soft spring from its place. `offsets` says how far each one is from it. */
export function createMotion(graph: Graph) {
  const offsets = graph.map(() => ({ x: 0, y: 0 }));
  const speeds = graph.map(() => ({ x: 0, y: 0 }));
  let held: number | null = null;

  function tick() {
    let moving = false;
    graph.forEach((node, i) => {
      if (i === held) return;
      const parent = node.parent === null ? null : offsets[node.parent];
      const pulled = held !== null && graph[held].parent === i ? offsets[held] : null;
      for (const axis of ["x", "y"] as const) {
        const target = (parent ? parent[axis] * FOLLOW[node.kind] : 0) + (pulled ? pulled[axis] * PULL : 0);
        speeds[i][axis] += ((target - offsets[i][axis]) * STIFFNESS - speeds[i][axis] * DAMPING) * STEP;
        offsets[i][axis] += speeds[i][axis] * STEP;
        if (Math.abs(target - offsets[i][axis]) > 0.05 || Math.abs(speeds[i][axis]) > 0.05) moving = true;
      }
    });
    return moving;
  }

  function settle() {
    for (const list of [offsets, speeds]) for (const point of list) point.x = point.y = 0;
  }

  let late = 0;
  return {
    offsets: offsets as readonly Readonly<Point>[],
    hold(at: number, x: number, y: number) {
      held = at;
      offsets[at].x = x;
      offsets[at].y = y;
      speeds[at].x = speeds[at].y = 0;
    },
    release() {
      held = null;
    },
    settle,
    /** Same speed on every screen. Returns false once everything is back in place. */
    step(seconds: number): boolean {
      late = Math.min(late + seconds, 0.1);
      let moving = true;
      for (; late >= STEP - 1e-9; late -= STEP) moving = tick();
      if (!moving && held === null) settle();
      return moving || held !== null;
    },
  };
}

/** The slow floating of a dot, in graph units. Never far, so it stays easy to click. */
export function drift(at: number, seconds: number, size: number): Point {
  const phase = at * 2.4;
  const pace = TURN / (14 + (at % 5) * 2);
  return { x: size * Math.sin(seconds * pace + phase), y: size * Math.cos(seconds * pace * 0.8 + phase * 1.7) };
}

const clampZoom = (k: number) => Math.min(3, Math.max(0.2, k));

export function zoomAt(view: View, x: number, y: number, factor: number): View {
  const k = clampZoom(view.k * factor);
  const ratio = k / view.k;
  return { x: x - (x - view.x) * ratio, y: y - (y - view.y) * ratio, k };
}

export function boundsOf(graph: Graph): Bounds {
  const xs = graph.map((n) => n.x);
  const ys = graph.map((n) => n.y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

export function fitView({ left, right, top, bottom }: Bounds, width: number, height: number): View {
  const margin = 20;
  const k = clampZoom(Math.min((width - 2 * margin) / (right - left || 1), (height - 2 * margin) / (bottom - top || 1), 1.4));
  return { x: width / 2 - ((left + right) / 2) * k, y: height / 2 - ((top + bottom) / 2) * k, k };
}

/** Index of the closest point that is within its own reach. */
export function nearest(points: readonly Point[], x: number, y: number, reach: (at: number) => number): number | null {
  let best: number | null = null;
  let closest = Infinity;
  points.forEach((point, i) => {
    const distance = Math.hypot(point.x - x, point.y - y);
    if (distance <= reach(i) && distance < closest) {
      best = i;
      closest = distance;
    }
  });
  return best;
}

export function wrapName(name: string, max: number): string[] {
  const lines: string[] = [];
  for (const word of name.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
