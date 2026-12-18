import { describe, expect, it } from "vitest";
import type { Subject } from "./catalog";
import { boundsOf, buildGraph, createMotion, fitView, nearest, neighbours, wrapName, zoomAt, type Graph } from "./graph";

const subject = (id: string, semester: number | null, count: number) =>
  ({ id, semester, files: Array.from({ length: count }, (_, i) => ({ id: `${id}/${i}` })), older: [{ id: `${id}/old` }] }) as unknown as Subject;

const two = [subject("a", 1, 60), subject("b", 1, 2), subject("c", 1, 20), subject("d", 2, 30), subject("e", 2, 1)];
const index = (graph: Graph, id: string) => graph.findIndex((n) => n.id === id);

describe("buildGraph", () => {
  it("joins semesters, subjects and current files, and leaves older versions out", () => {
    const graph = buildGraph(two, true);
    const parent = (id: string) => graph[graph[index(graph, id)].parent!]?.id;
    expect(graph).toHaveLength(2 + 5 + 113);
    expect(index(graph, "a/old")).toBe(-1);
    expect(graph.filter((n) => n.parent === null)).toHaveLength(1);
    expect(parent("a/3")).toBe("a");
    expect(parent("d")).toBe("semester-2");
    expect(parent("semester-2")).toBe("semester-1");
  });

  it("gives a year without semesters a single center", () => {
    const graph = buildGraph([subject("a", null, 1), subject("b", null, 1)], true);
    expect(graph.filter((n) => n.kind === "semester").map((n) => n.semester)).toEqual([null]);
  });

  it("is empty without subjects", () => {
    expect(buildGraph([], true)).toEqual([]);
  });

  it.each([true, false])("keeps every dot apart from the others (wide: %s)", (wide) => {
    const graph = buildGraph(two, wide);
    for (const [i, a] of graph.entries()) {
      for (const b of graph.slice(i + 1)) {
        const room = a.kind === "file" && b.kind === "file" ? 13 : 55;
        expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} ${b.id}`).toBeGreaterThan(room);
      }
    }
  });

  it("puts semesters side by side in a wide box, one under the other in a tall one", () => {
    const size = (wide: boolean) => {
      const b = boundsOf(buildGraph(two, wide));
      return (b.right - b.left) / (b.bottom - b.top);
    };
    expect(size(true)).toBeGreaterThan(1);
    expect(size(false)).toBeLessThan(1);
  });
});

describe("neighbours", () => {
  it("is the dot itself, its parent and its children", () => {
    const graph = buildGraph(two, true);
    const ids = [...neighbours(graph, index(graph, "b"))].map((i) => graph[i].id).sort();
    expect(ids).toEqual(["b", "b/0", "b/1", "semester-1"]);
  });
});

describe("createMotion", () => {
  const run = (motion: ReturnType<typeof createMotion>, seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) motion.step(1 / 60);
  };

  it("moves the dragged dot exactly, pulls its files along, and leaves other subjects alone", () => {
    const graph = buildGraph(two, true);
    const motion = createMotion(graph);
    motion.hold(index(graph, "a"), 100, 50);
    run(motion, 3);
    expect(motion.offsets[index(graph, "a")]).toMatchObject({ x: 100, y: 50 });
    expect(motion.offsets[index(graph, "a/0")].x).toBeGreaterThan(60);
    expect(Math.abs(motion.offsets[index(graph, "c")].x)).toBeLessThan(10);
  });

  it("floats back home after the release", () => {
    const graph = buildGraph(two, true);
    const motion = createMotion(graph);
    motion.hold(index(graph, "a"), 300, 0);
    run(motion, 1);
    motion.release();
    expect(motion.step(1 / 60)).toBe(true);
    run(motion, 6);
    expect(motion.step(1 / 60)).toBe(false);
    expect(motion.offsets.every((o) => o.x === 0 && o.y === 0)).toBe(true);
  });

  it("stays stable after a long pause between two frames", () => {
    const graph = buildGraph(two, true);
    const motion = createMotion(graph);
    motion.hold(index(graph, "a"), 300, 0);
    motion.step(30);
    motion.release();
    motion.step(30);
    expect(motion.offsets.every((o) => Math.abs(o.x) <= 300)).toBe(true);
  });
});

describe("view", () => {
  it("keeps the point under the pointer in place while zooming, within limits", () => {
    const view = zoomAt({ x: 10, y: 20, k: 1 }, 110, 220, 2);
    expect(view).toEqual({ x: -90, y: -180, k: 2 });
    expect(zoomAt(view, 0, 0, 1000).k).toBeLessThan(10);
    expect(zoomAt(view, 0, 0, 0.0001).k).toBeGreaterThan(0.1);
  });

  it("fits and centers the whole graph", () => {
    const view = fitView({ left: -100, right: 300, top: -100, bottom: 100 }, 400, 400);
    expect(view.x + 100 * view.k).toBeCloseTo(200);
    expect(view.y).toBeCloseTo(200);
    expect(400 * view.k).toBeLessThanOrEqual(400);
  });
});

describe("nearest", () => {
  it("finds the closest point in reach", () => {
    const points = [{ x: 0, y: 0 }, { x: 10, y: 0 }];
    expect(nearest(points, 7, 0, () => 5)).toBe(1);
    expect(nearest(points, 50, 0, () => 5)).toBe(null);
  });
});

describe("wrapName", () => {
  it("breaks between words and never drops one", () => {
    expect(wrapName("Systems Logique & Architecture des Ordinateurs", 18)).toEqual(["Systems Logique &", "Architecture des", "Ordinateurs"]);
    expect(wrapName("Analyse", 18)).toEqual(["Analyse"]);
  });
});
