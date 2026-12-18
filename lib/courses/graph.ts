import { bySemester, type CourseFile, type Subject } from "./catalog";
import { fileLinks } from "./fileLinks";
import { cloud, gather, type Point } from "./layout";

type Place = { id: string; x: number; y: number; /** Index of the dot it hangs on. */ parent: number | null };
export type GraphNode = Place &
  (
    | { kind: "semester"; semester: number | null; subjects: Subject[] }
    | { kind: "subject"; subject: Subject }
    /** `links`: earlier files of the same subject that go with this one. */
    | { kind: "file"; subject: Subject; file: CourseFile; links: number[] }
  );
/** Each dot has at most one parent, and parents come before their children. */
export type Graph = GraphNode[];

export type View = Point & { k: number };
export type Bounds = { left: number; right: number; top: number; bottom: number };

/** Room around a semester's dot and name. Tall boxes are phones, where names are bigger next to the rest. */
const MIDDLE = { wide: 66, tall: 125 };

/** Semester, then its subjects, then their files. `wide` puts the semesters side by side. */
export function buildGraph(subjects: readonly Subject[], wide: boolean): Graph {
  const graph: Graph = [];
  let edge = 0;
  const groups = bySemester(subjects);
  const middle = wide ? MIDDLE.wide : MIDDLE.tall;
  // One semester fills the box alone. Two share its long side, so each one stays round.
  const flat = groups.length > 1 ? 1 : wide ? 1.2 : 0.85;
  for (const group of groups) {
    const links = group.subjects.map((subject) => fileLinks(subject.files));
    const clouds = group.subjects.map((subject, i) => cloud(subject.files.map((f) => f.id), links[i]));
    const circles = gather(
      group.subjects.map((subject, i) => ({ id: subject.id, r: clouds[i].radius })),
      middle,
      flat,
    );
    const from = Math.min(-middle, ...circles.map((c) => (wide ? c.x : c.y) - c.r));
    const to = Math.max(middle, ...circles.map((c) => (wide ? c.x : c.y) + c.r));
    const along = edge - from;
    edge += to - from + 30;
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
      const x = center.x + circles[i].x;
      const y = center.y + circles[i].y;
      const subjectAt = graph.length;
      graph.push({ kind: "subject", id: subject.id, x, y, parent: semesterAt, subject });
      subject.files.forEach((file, j) => {
        const place = clouds[i].places[j];
        const before = links[i].flatMap(([a, b]) => (Math.max(a, b) === j ? [subjectAt + 1 + Math.min(a, b)] : []));
        graph.push({ kind: "file", id: file.id, x: x + place.x, y: y + place.y, parent: subjectAt, subject, file, links: before });
      });
    });
  }
  return graph;
}

export type Edge = { from: number; to: number; kind: "parent" | "link" };

/** Every line of the graph. */
export function edgesOf(graph: Graph): Edge[] {
  return graph.flatMap((node, to): Edge[] => [
    ...(node.parent === null ? [] : [{ from: node.parent, to, kind: "parent" as const }]),
    ...(node.kind === "file" ? node.links.map((from) => ({ from, to, kind: "link" as const })) : []),
  ]);
}

/** A dot and all those a line joins to it. */
export function neighbours(graph: Graph, at: number): Set<number> {
  const near = new Set([at]);
  for (const { from, to } of edgesOf(graph)) {
    if (from === at) near.add(to);
    if (to === at) near.add(from);
  }
  return near;
}

/** How much of its parent's move a dot follows. */
const FOLLOW = { file: 0.85, subject: 0.35, semester: 0.15 };
/** How much a dragged dot pulls its parent, and the files linked to it. */
const PULL = 0.12;
const PULL_LINKED = 0.45;
const STIFFNESS = 30;
const DAMPING = 7;
const STEP = 1 / 60;

/** Every dot hangs on a soft spring from its place. `offsets` says how far each one is from it. */
export function createMotion(graph: Graph) {
  const offsets = graph.map(() => ({ x: 0, y: 0 }));
  const speeds = graph.map(() => ({ x: 0, y: 0 }));
  const edges = edgesOf(graph);
  let held: number | null = null;
  let pulls = new Map<number, number>();

  function tick() {
    let moving = false;
    graph.forEach((node, i) => {
      if (i === held) return;
      const parent = node.parent === null ? null : offsets[node.parent];
      const pull = held === null ? 0 : (pulls.get(i) ?? 0);
      for (const axis of ["x", "y"] as const) {
        const target = (parent ? parent[axis] * FOLLOW[node.kind] : 0) + (pull ? offsets[held!][axis] * pull : 0);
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
      if (held !== at) {
        held = at;
        pulls = new Map(
          edges
            .filter(({ from, to, kind }) => to === at || (from === at && kind === "link"))
            .map(({ from, to, kind }) => [from === at ? to : from, kind === "link" ? PULL_LINKED : PULL]),
        );
      }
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

const TURN = 2 * Math.PI;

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
  // Names may stick out of the graph a little.
  const margin = Math.max(20, Math.min(width * 0.05, 64));
  const k = clampZoom(Math.min((width - 2 * margin) / (right - left || 1), (height - 48) / (bottom - top || 1), 1.4));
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

/** Boxes on the screen that may not cover each other. The first ones win. Says which of them stay. */
export function withoutOverlap(boxes: readonly Bounds[], taken: readonly Bounds[]): boolean[] {
  const kept = [...taken];
  return boxes.map((box) => {
    const free = kept.every((k) => box.right <= k.left || box.left >= k.right || box.bottom <= k.top || box.top >= k.bottom);
    if (free) kept.push(box);
    return free;
  });
}
