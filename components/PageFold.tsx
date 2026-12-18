"use client";

import { useEffect, useRef } from "react";
import { flapPoints, foldLength } from "@/lib/tree/fold";

// The ring closes first, then the page turns.
const WAIT_MS = 500;
const FOLD_MS = 1000;

/**
 * Turns the page over once when a focus session ends.
 * It stays under the radio: YouTube's rules forbid drawing anything over the player.
 */
export function PageFold({ onDone }: { onDone: () => void }) {
  const flapRef = useRef<SVGPolygonElement>(null);

  useEffect(() => {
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
  }, [onDone]);

  return (
    <svg data-fold="sheet" aria-hidden="true" className="pointer-events-none fixed inset-0 z-5 size-full">
      <polygon ref={flapRef} className="fill-clay" />
    </svg>
  );
}

/** The folded corner that stays during a break. It sits behind the text of its panel. */
export function PageCorner({ shown, late }: { shown: boolean; late: boolean }) {
  return (
    <svg
      data-fold="corner"
      viewBox="0 0 10 10"
      aria-hidden="true"
      className={`pointer-events-none fixed bottom-0 left-0 -z-1 size-12 origin-bottom-left transition-transform duration-300 ease-out sm:size-16 desk:absolute ${
        shown ? "scale-100" : "scale-0"
      } ${late ? "delay-[1400ms]" : ""}`}
    >
      <path d="M0 0L0 10L10 10Z" className="fill-paper-line" />
      <path d="M0 0L10 0L10 10Z" className="fill-clay" />
    </svg>
  );
}
