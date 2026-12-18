"use client";

import { useSyncExternalStore } from "react";

/** Same width as the `desk:` breakpoint in globals.css: sidebar, timer and radio fit side by side. */
const WIDE = "(min-width: 78rem)";

function subscribe(listener: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export function useWide(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);
}
