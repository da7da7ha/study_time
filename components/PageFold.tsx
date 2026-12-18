"use client";

import { useEffect, useRef } from "react";
import { flapPoints, foldLength } from "@/lib/tree/fold";

// The ring closes first, then the page turns.
const WAIT_MS = 500;
const FOLD_MS = 1000;

type Props = { folding: boolean; isBreak: boolean; onDone: () => void };

/**
 * Turns the page over once when a focus session ends, and leaves a folded corner during breaks.
 * It stays under the radio: YouTube's rules forbid drawing anything over the player.
 */
export function PageFold({ folding, isBreak, onDone }: Props) {
  const flapRef = useRef<SVGPolygonElement>(null);

  useEffect(() => {
    if (!folding) return;
    const begin = performance.now() + WAIT_MS;
    let frame = requestAnimationFrame(function draw(now) {
      const t = Math.min(1, Math.max(0, (now - begin) / FOLD_MS));
      const eased = t * t * (3 - 2 * t);
      const { clientWidth: width, clientHeight: height } = document.documentElement;
      const points = flapPoints(width, height, eased * foldLength(width, height));
      flapRef.current?.setAttribute("points", points.map((p) => p.join(",")).join(" "));
      if (t < 1) frame = requestAnimationFrame(draw);
      else onDone();
    });
    return () => cancelAnimationFrame(frame);
  }, [folding, onDone]);

  return (
    <>
      {folding && (
        <svg data-fold="sheet" aria-hidden="true" className="pointer-events-none fixed inset-0 z-5 size-full">
          <polygon ref={flapRef} className="fill-clay" />
        </svg>
      )}
      <svg
        data-fold="corner"
        viewBox="0 0 10 10"
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-0 left-0 -z-1 size-12 origin-bottom-left transition-transform duration-300 ease-out sm:size-16 ${
          isBreak ? "scale-100" : "scale-0"
        } ${folding ? "delay-[1400ms]" : ""}`}
      >
        <path d="M0 0L0 10L10 10Z" className="fill-paper-line" />
        <path d="M0 0L10 0L10 10Z" className="fill-clay" />
      </svg>
    </>
  );
}
