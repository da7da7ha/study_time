"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { buildGraph, edgesOf, neighbours } from "@/lib/courses/graph";
import type { Subject } from "@/lib/courses/catalog";
import { useCourses } from "@/lib/courses/useCourses";
import { useFloatingGraph } from "@/lib/courses/useFloatingGraph";
import { useT } from "@/lib/i18n/useLocale";
import { useStudied } from "@/lib/studied";
import { yearStore, type Year } from "@/lib/year";
import { CoursesStatus } from "./CoursesStatus";
import { FileActions } from "./FileActions";
import { FileDot, SemesterDot, SubjectStar } from "./GalaxyDots";

export function GalaxyPage() {
  const year = yearStore.use();
  return year && <Galaxy key={year} year={year} />;
}

function Galaxy({ year }: { year: Year }) {
  const t = useT();
  const { status, subjects } = useCourses(year);

  return (
    <div className="flex w-full flex-1 flex-col p-4 sm:px-6">
      {/* On wide screens the sky starts behind this text, so nothing is cut under it. */}
      <div className="pointer-events-none z-1 flex flex-col items-start desk:h-[72px]">
        <h1 className="bg-paper font-serif text-2xl font-semibold sm:text-3xl">{t.nav.galaxy}</h1>
        <p className="mt-1 mb-3 bg-paper text-sm text-ink-muted">{t.galaxy.intro}</p>
      </div>
      <CoursesStatus year={year} status={status} />
      {subjects.length > 0 && <Sky year={year} subjects={subjects} />}
    </div>
  );
}

function Sky({ year, subjects }: { year: Year; subjects: readonly Subject[] }) {
  const t = useT();
  const studied = useStudied();
  const clearRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(true);
  const [focused, setFocused] = useState<number | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const graph = useMemo(() => buildGraph(subjects, wide), [subjects, wide]);
  const edges = useMemo(() => edgesOf(graph), [graph]);
  // Files first and semesters last, so a name is never covered.
  const drawn = useMemo(() => {
    const all = graph.map((node, i) => ({ node, i }));
    return (["file", "subject", "semester"] as const).flatMap((kind) => all.filter(({ node }) => node.kind === kind));
  }, [graph]);
  const { hovered, zoom, fit, reveal } = useFloatingGraph(svgRef, clearRef, tipRef, graph, (at) => {
    const node = at === null ? null : graph[at];
    setOpenId(node?.kind === "file" ? node.id : null);
  });

  useEffect(() => {
    const clear = clearRef.current!;
    const size = new ResizeObserver(() => setWide(clear.clientWidth >= clear.clientHeight));
    size.observe(clear);
    return () => size.disconnect();
  }, []);

  useEffect(() => {
    if (!openId) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenId(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId]);

  const active = hovered ?? focused;
  const lit = useMemo(() => (active === null ? null : neighbours(graph, active)), [graph, active]);
  const pointed = hovered === null ? undefined : graph[hovered];
  const open = graph.find((node) => node.id === openId);
  const tools: { icon: IconName; label: string; run: () => void }[] = [
    { icon: "plus", label: t.galaxy.zoomIn, run: () => zoom(1.3) },
    { icon: "minus", label: t.galaxy.zoomOut, run: () => zoom(1 / 1.3) },
    { icon: "fit", label: t.galaxy.seeAll, run: fit },
  ];

  return (
    // Up to the edges of the page's frame, so a moved or zoomed graph is not cut before them.
    <div className="sky relative -mx-4 -mb-4 min-h-[65dvh] flex-1 sm:-mx-6 desk:-mt-[88px] desk:min-h-96">
      <div ref={clearRef} className="sky-clear absolute inset-x-4 top-0 bottom-4 sm:inset-x-6 desk:top-[88px]" />
      <svg
        ref={svgRef}
        role="group"
        aria-label={t.nav.galaxy}
        className="group/sky absolute inset-0 size-full cursor-grab touch-none overflow-hidden select-none"
      >
        <g data-view>
          <g aria-hidden="true">
            {edges.map(({ from, to, kind }) => {
              const on = active === from || active === to;
              const color = on ? "stroke-ink-muted" : kind === "link" ? "stroke-ink-muted/70" : "stroke-node-off";
              return (
                <line
                  key={`${from}-${to}`}
                  data-line
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={on ? 1.75 : 1}
                  className={`transition-opacity duration-150 ${color} ${active !== null && !on ? "opacity-30" : ""}`}
                />
              );
            })}
          </g>
          {drawn.map(({ node, i }) => (
            <g key={node.id} data-node={i} className={`group/dot transition-opacity duration-150 ${lit && !lit.has(i) ? "opacity-30" : ""}`}>
              {node.kind === "semester" && <SemesterDot semester={node.semester} subjects={node.subjects} year={year} studied={studied} />}
              {node.kind === "subject" && (
                <SubjectStar
                  subject={node.subject}
                  studied={studied}
                  onFocus={() => {
                    setFocused(i);
                    reveal(i);
                  }}
                  onBlur={() => setFocused(null)}
                />
              )}
              {node.kind === "file" && <FileDot title={node.file.title} studied={studied.has(node.id)} open={node.id === openId} />}
            </g>
          ))}
        </g>
      </svg>
      <div ref={tipRef} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 flex w-64 justify-center">
        {pointed?.kind === "file" && (
          <span className="rounded-md border border-node-off bg-paper px-2 py-1 text-center text-xs wrap-anywhere">{pointed.file.title}</span>
        )}
      </div>
      <div className="absolute top-0 right-4 flex flex-col gap-1.5 sm:right-6 desk:top-[88px]">
        {tools.map(({ icon, label, run }) => (
          <button
            key={icon}
            type="button"
            aria-label={label}
            title={label}
            onClick={run}
            className="grid size-10 cursor-pointer place-items-center rounded-lg border border-node-off bg-paper transition-colors duration-150 hover:border-ink-muted hover:bg-paper-line"
          >
            <Icon name={icon} />
          </button>
        ))}
      </div>
      {open?.kind === "file" && (
        <section aria-label={open.file.title} className="panel absolute bottom-4 left-4 w-[calc(100%-2rem)] max-w-sm bg-paper p-3.5 text-sm">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="font-medium wrap-anywhere">{open.file.title}</h2>
              <p className="mt-0.5 mb-3 text-ink-muted">
                {open.subject.name} · {t.files.types[open.file.type]}
                {studied.has(open.id) && ` · ${t.subjects.done}`}
              </p>
            </div>
            <button
              type="button"
              aria-label={t.galaxy.close}
              onClick={() => setOpenId(null)}
              className="-mt-1.5 -mr-1.5 grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-paper-line"
            >
              <Icon name="close" />
            </button>
          </div>
          <FileActions file={open.file} year={year} />
        </section>
      )}
    </div>
  );
}
