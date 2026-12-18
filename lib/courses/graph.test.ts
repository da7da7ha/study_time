import { describe, expect, it } from "vitest";
import type { Subject } from "./catalog";
import { boundsOf, buildGraph, createMotion, edgesOf, fitView, nearest, neighbours, withoutOverlap, wrapName, zoomAt, type Graph } from "./graph";

const subject = (id: string, semester: number | null, count: number) =>
  ({ id, semester, files: Array.from({ length: count }, (_, i) => ({ id: `${id}/${i}`, title: i < 6 ? `Chapter ${i + 1}` : `Notes ${id}`, type: "Cours" })), older: [{ id: `${id}/old` }] }) as unknown as Subject;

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

  it("is the same on every visit", () => {
    expect(buildGraph(two, true)).toEqual(buildGraph(two, true));
  });

  it("scatters files at different distances, not on a circle", () => {
    const graph = buildGraph(two, true);
    const at = graph[index(graph, "c")];
    const far = graph.filter((n) => n.parent === index(graph, "c")).map((n) => Math.hypot(n.x - at.x, n.y - at.y));
    expect(Math.max(...far) - Math.min(...far)).toBeGreaterThan(40);
  });

  it("joins files that go together", () => {
    const graph = buildGraph(two, true);
    const links = edgesOf(graph).filter((e) => e.kind === "link").map((e) => `${graph[e.from].id} ${graph[e.to].id}`);
    expect(links).toContain("a/0 a/1");
    expect(links).toContain("c/4 c/5");
    expect(links).not.toContain("a/5 a/6");
    expect(edgesOf(graph).filter((e) => e.kind === "parent")).toHaveLength(graph.length - 1);
  });

  it.each([true, false])("keeps every dot apart from the others (wide: %s)", (wide) => {
    const graph = buildGraph(two, wide);
    for (const [i, a] of graph.entries()) {
      for (const b of graph.slice(i + 1)) {
        const room = a.kind === "file" && b.kind === "file" ? 20 : 50;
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
  it("is the dot itself, its parent, its children and its linked files", () => {
    const linked = buildGraph(two, true);
    expect([...neighbours(linked, index(linked, "a/1"))].map((i) => linked[i].id).sort()).toEqual(["a", "a/0", "a/1", "a/2"]);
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

  it("pulls the linked files of a dragged file more than the others", () => {
    const graph = buildGraph(two, true);
    const motion = createMotion(graph);
    motion.hold(index(graph, "a/1"), 100, 0);
    run(motion, 3);
    expect(motion.offsets[index(graph, "a/2")].x).toBeGreaterThan(40);
    expect(motion.offsets[index(graph, "a/5")].x).toBeLessThan(20);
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

describe("withoutOverlap", () => {
  it("hides a name that would cover another one", () => {
    const at = (left: number) => ({ left, right: left + 10, top: 0, bottom: 5 });
    expect(withoutOverlap([at(0), at(5), at(10), at(30)], [at(25)])).toEqual([true, false, true, false]);
  });
});
