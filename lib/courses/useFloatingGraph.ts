"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { boundsOf, createMotion, drift, fitView, nearest, zoomAt, type Graph, type GraphNode, type Point, type View } from "./graph";

const DRIFT = { semester: 3, subject: 5, file: 2 };
const SIZE = { semester: 12, subject: 26, file: 6 };
/** Pixels a pointer may shake before a click becomes a drag. */
const SHAKE = 5;
/** Below this zoom (phones, mostly) the SVG gets [data-far], and names are cut to stay out of each other's way. */
const FAR = 0.5;

/** Stars and names never get smaller than 80% on screen, however far the view is. */
const starScale = (k: number) => Math.max(1, 0.8 / k);
const sizeOf = (node: GraphNode, k: number) => SIZE[node.kind] * (node.kind === "file" ? Math.sqrt(starScale(k)) : starScale(k));

type Controls = { zoom: (factor: number) => void; fit: () => void; reveal: (at: number) => void };

/**
 * Moves the dots, lines and view of an SVG without going through React, which would be slow at each frame.
 * `clearRef` is the part of the SVG that nothing covers: the whole graph is fitted there.
 * The tip is a 256px wide box that follows the hovered dot.
 * In the SVG: one [data-view] group, and one [data-node] per dot holding its index, and one [data-line] per dot with a parent, in order.
 */
export function useFloatingGraph(
  svgRef: RefObject<SVGSVGElement | null>,
  clearRef: RefObject<HTMLElement | null>,
  tipRef: RefObject<HTMLElement | null>,
  graph: Graph,
  onPick: (at: number | null) => void,
) {
  const [hovered, setHovered] = useState<number | null>(null);
  const controls = useRef<Controls | null>(null);
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });

  useEffect(() => {
    const svg = svgRef.current;
    const clear = clearRef.current;
    if (!svg || !clear || !graph.length) return;
    const viewGroup = svg.querySelector<SVGGElement>("[data-view]")!;
    const dots: SVGGElement[] = [];
    for (const dot of svg.querySelectorAll<SVGGElement>("[data-node]")) dots[Number(dot.dataset.node)] = dot;
    const lines = svg.querySelectorAll<SVGLineElement>("[data-line]");
    const joined = graph.flatMap((node, i) => (node.parent === null ? [] : [[node.parent, i] as const]));
    const bounds = boundsOf(graph);
    const motion = createMotion(graph);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const positions: Point[] = graph.map(({ x, y }) => ({ x, y }));
    const pointers = new Map<number, Point>();
    let view: View = { x: 0, y: 0, k: 1 };
    let fitted = true;
    let drag: { at: number | null; from: Point; start: Point; moved: boolean } | null = null;
    let over: number | null = null;
    let frame = 0;
    let before = 0;
    let clock = 0;

    function placeTip() {
      if (over === null || !tipRef.current) return;
      const x = Math.min(Math.max(positions[over].x * view.k + view.x, 128), svg!.clientWidth - 128);
      const y = positions[over].y * view.k + view.y + sizeOf(graph[over], view.k) * view.k + 6;
      tipRef.current.style.transform = `translate(${x - 128}px, ${y}px)`;
    }

    function hover(at: number | null) {
      over = at;
      placeTip();
      setHovered(at);
    }

    function place() {
      graph.forEach((node, i) => {
        const float = still.matches ? { x: 0, y: 0 } : drift(i, clock, DRIFT[node.kind]);
        // Files float with their subject.
        if (node.kind === "file" && !still.matches) {
          const subject = drift(node.parent!, clock, DRIFT.subject);
          float.x += subject.x;
          float.y += subject.y;
        }
        positions[i].x = node.x + motion.offsets[i].x + float.x;
        positions[i].y = node.y + motion.offsets[i].y + float.y;
        dots[i].setAttribute("transform", `translate(${positions[i].x.toFixed(2)} ${positions[i].y.toFixed(2)})`);
      });
      joined.forEach(([a, b], i) => {
        lines[i].setAttribute("x1", positions[a].x.toFixed(2));
        lines[i].setAttribute("y1", positions[a].y.toFixed(2));
        lines[i].setAttribute("x2", positions[b].x.toFixed(2));
        lines[i].setAttribute("y2", positions[b].y.toFixed(2));
      });
      placeTip();
    }

    function loop(now: number) {
      const seconds = Math.min((now - before) / 1000, 0.1);
      before = now;
      clock += seconds;
      const moving = motion.step(seconds);
      place();
      // With reduced motion nothing floats, so it rests until the next drag.
      frame = moving || !still.matches ? requestAnimationFrame(loop) : 0;
    }

    function wake() {
      if (frame) return;
      before = performance.now();
      frame = requestAnimationFrame(loop);
    }

    function show(next: View) {
      view = next;
      viewGroup.setAttribute("transform", `translate(${view.x} ${view.y}) scale(${view.k})`);
      svg!.style.setProperty("--star", String(starScale(view.k)));
      svg!.style.setProperty("--dot", String(Math.sqrt(starScale(view.k))));
      svg!.toggleAttribute("data-far", view.k < FAR);
      placeTip();
    }

    function move(next: View) {
      fitted = false;
      show(next);
    }

    function fit() {
      fitted = true;
      const { offsetLeft, offsetTop, clientWidth, clientHeight } = clear!;
      const inside = fitView(bounds, clientWidth, clientHeight);
      show({ ...inside, x: inside.x + offsetLeft, y: inside.y + offsetTop });
    }

    const local = (e: MouseEvent): Point => {
      const box = svg.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };

    function hit({ x, y }: Point) {
      const reach = (i: number) => Math.max(sizeOf(graph[i], view.k) + 3, 12 / view.k);
      return nearest(positions, (x - view.x) / view.k, (y - view.y) / view.k, reach);
    }

    function letGo() {
      motion.release();
      if (still.matches) motion.settle();
      drag = null;
      svg!.style.cursor = "";
      wake();
    }

    function onDown(e: PointerEvent) {
      if (e.button !== 0) return;
      const point = local(e);
      pointers.set(e.pointerId, point);
      if (pointers.size > 1) {
        // A second finger: from now on it is a pinch.
        letGo();
        for (const id of pointers.keys()) svg!.setPointerCapture(id);
        return;
      }
      const at = hit(point);
      drag = { at, from: point, start: at === null ? { x: view.x, y: view.y } : { ...motion.offsets[at] }, moved: false };
    }

    function onMove(e: PointerEvent) {
      const point = local(e);
      const last = pointers.get(e.pointerId);
      if (!last) {
        const at = hit(point);
        svg!.style.cursor = at === null ? "" : "pointer";
        hover(at);
        return;
      }
      pointers.set(e.pointerId, point);
      if (pointers.size === 2) {
        const other = [...pointers].find(([id]) => id !== e.pointerId)![1];
        const spread = (p: Point) => Math.hypot(p.x - other.x, p.y - other.y) || 1;
        const zoomed = zoomAt(view, (last.x + other.x) / 2, (last.y + other.y) / 2, spread(point) / spread(last));
        move({ ...zoomed, x: zoomed.x + (point.x - last.x) / 2, y: zoomed.y + (point.y - last.y) / 2 });
        return;
      }
      if (!drag) return;
      const dx = point.x - drag.from.x;
      const dy = point.y - drag.from.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < SHAKE) return;
        drag.moved = true;
        // Capturing only now keeps plain clicks on links working, and stops the click that ends a drag.
        svg!.setPointerCapture(e.pointerId);
        svg!.style.cursor = "grabbing";
        hover(drag.at);
      }
      if (drag.at === null) move({ ...view, x: drag.start.x + dx, y: drag.start.y + dy });
      else {
        motion.hold(drag.at, drag.start.x + dx / view.k, drag.start.y + dy / view.k);
        wake();
      }
    }

    function onUp(e: PointerEvent) {
      if (!pointers.delete(e.pointerId) || !drag) return;
      const { at, moved } = drag;
      letGo();
      if (e.type === "pointerup" && !moved) pick.current(at);
      if (e.pointerType !== "mouse") hover(null);
    }

    const onLeave = () => !drag && hover(null);
    const onDragStart = (e: Event) => e.preventDefault();

    function onWheel(e: WheelEvent) {
      e.preventDefault();
      const { x, y } = local(e);
      const pixels = e.deltaY * (e.deltaMode === 1 ? 20 : 1);
      move(zoomAt(view, x, y, Math.exp(-Math.max(-150, Math.min(150, pixels)) * 0.002)));
    }

    controls.current = {
      fit,
      zoom: (factor) => move(zoomAt(view, svg.clientWidth / 2, svg.clientHeight / 2, factor)),
      reveal(at) {
        const x = positions[at].x * view.k + view.x;
        const y = positions[at].y * view.k + view.y;
        const { offsetLeft: left, offsetTop: top, clientWidth: w, clientHeight: h } = clear;
        if (x < left + 40 || y < top + 40 || x > left + w - 40 || y > top + h - 60) {
          move({ ...view, x: view.x + left + w / 2 - x, y: view.y + top + h / 2 - y });
        }
      },
    };

    const size = new ResizeObserver(() => fitted && fit());
    size.observe(clear);
    fit();
    place();
    wake();
    svg.addEventListener("pointerdown", onDown);
    svg.addEventListener("pointermove", onMove);
    svg.addEventListener("pointerleave", onLeave);
    svg.addEventListener("dragstart", onDragStart);
    svg.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    still.addEventListener("change", wake);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      controls.current = null;
      svg.removeEventListener("pointerdown", onDown);
      svg.removeEventListener("pointermove", onMove);
      svg.removeEventListener("pointerleave", onLeave);
      svg.removeEventListener("dragstart", onDragStart);
      svg.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      still.removeEventListener("change", wake);
    };
  }, [svgRef, clearRef, tipRef, graph]);

  return {
    hovered,
    zoom: (factor: number) => controls.current?.zoom(factor),
    fit: () => controls.current?.fit(),
    reveal: (at: number) => controls.current?.reveal(at),
  };
}
