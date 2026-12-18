"use client";

import { useLayoutEffect, useState } from "react";
import { place, type Box, type Placement } from "./panel";

const toBox = ({ left, top, width, height }: DOMRect): Box => ({ left, top, width, height });

function measure(): Placement {
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  const visible = window.visualViewport;
  const radio = document.querySelector<HTMLElement>(".radio");
  const main = document.getElementById("main");
  return place({
    width,
    height,
    // Zooming in also makes the visible part smaller, but that is not a keyboard.
    view: visible && visible.scale === 1 ? { top: visible.offsetTop, height: visible.height } : { top: 0, height },
    radio: radio && { box: toBox(radio.getBoundingClientRect()), docked: radio.dataset.radio === "inline" || getComputedStyle(radio).position === "fixed" },
    main: main ? toBox(main.getBoundingClientRect()) : { left: 0, top: 0, width, height },
  });
}

/** Follows the radio, the window and the phone's keyboard. `layout` changes when the radio comes, goes or moves. */
export function usePlacement(layout: string): Placement | null {
  const [placement, setPlacement] = useState<Placement | null>(null);

  useLayoutEffect(() => {
    const update = () =>
      setPlacement((old) => {
        const next = measure();
        return JSON.stringify(old) === JSON.stringify(next) ? old : next;
      });
    update();
    const size = new ResizeObserver(update);
    for (const element of document.querySelectorAll(".radio, #main")) size.observe(element);
    const visible = window.visualViewport;
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    visible?.addEventListener("resize", update);
    visible?.addEventListener("scroll", update);
    return () => {
      size.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
      visible?.removeEventListener("resize", update);
      visible?.removeEventListener("scroll", update);
    };
  }, [layout]);

  return placement;
}
