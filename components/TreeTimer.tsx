import type { CSSProperties } from "react";
import { ringPath, treeLayout } from "@/lib/tree/rings";

type Props = {
  finished: number;
  isBreak: boolean;
  /** Part of the session that has passed, from 0 to 1. */
  progress: number;
  /** True for a moment when a session ends by itself: its ring swells once. */
  closing: boolean;
};

/** A slice of wood with one ring per focus session finished today, and the current one being drawn. */
export function TreeTimer({ finished, isBreak, progress, closing }: Props) {
  const { rings, active, bark, width } = treeLayout(finished, !isBreak);

  return (
    <svg viewBox="-50 -50 100 100" className="size-full -rotate-90 fill-none" aria-hidden="true">
      <path d={ringPath(bark)} strokeWidth="1.2" className="fill-paper-line stroke-ink-muted" />
      {rings.map((radius, i) => (
        <path
          key={i}
          data-ring="finished"
          d={ringPath(radius)}
          strokeWidth={width}
          style={{ "--ring-swell": `${width * 2}px` } as CSSProperties}
          className={`stroke-moss ${closing && i === rings.length - 1 ? "ring-closing" : ""}`}
        />
      ))}
      {active !== null && (
        <>
          <path d={ringPath(active)} strokeWidth={width} className="stroke-node-off" />
          <path
            data-ring="active"
            d={ringPath(active)}
            pathLength={1}
            strokeWidth={width}
            strokeDasharray={`${progress} 1`}
            className="stroke-moss transition-[stroke-dasharray] duration-300 ease-linear"
          />
        </>
      )}
      {isBreak && (
        <circle
          data-ring="break"
          r="48"
          pathLength={1}
          strokeWidth="1.8"
          strokeDasharray={progress === 0 ? undefined : `${1 - progress} 1`}
          className="stroke-clay transition-[stroke-dasharray] duration-300 ease-linear"
        />
      )}
    </svg>
  );
}
