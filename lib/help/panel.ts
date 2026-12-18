export type HelpEvent =
  | { type: "open" | "close" }
  /** `dialogOpen`: a dialog above the panel, which then gets the key. */
  | { type: "escape"; dialogOpen: boolean }
  | { type: "press"; large: boolean; on: "help" | "radio" | "bar" | "page" };

export function helpOpen(open: boolean, event: HelpEvent): boolean {
  switch (event.type) {
    case "open":
      return true;
    case "close":
      return false;
    case "escape":
      return open && event.dialogOpen;
    case "press":
      return open && !(event.large && event.on === "page");
  }
}

/** Where Tab goes to stay inside the panel. Null when the browser's own choice is right. */
export function nextFocus(count: number, current: number, backwards: boolean): number | null {
  if (count === 0) return null;
  if (backwards) return current <= 0 ? count - 1 : null;
  return current === -1 || current === count - 1 ? 0 : null;
}

export type Box = { left: number; top: number; width: number; height: number };
export type Screen = {
  width: number;
  height: number;
  /** The part that can be seen, without the phone's keyboard. */
  view: { top: number; height: number };
  /** `docked` is false on short screens, where the radio scrolls with the page. */
  radio: { box: Box; docked: boolean } | null;
  main: Box;
};
export type Placement = {
  panel: Box;
  button: Box;
  /** Room to leave free on the right of the page, so the timer is not under the panel. */
  shift: number;
  /** The panel cannot avoid the radio here: the music must be paused. */
  covers: boolean;
};

export const LARGE = 768;
const TOP_BAR = 64;
const GAP = 10;
const PANEL = 440;
const BUTTON = 56;
const MIN_MAIN = 320;

const overlap = (a: Box, b: Box) =>
  a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

/** YouTube's rules forbid covering the player, so the radio always gets its room first. */
export function place({ width, height, view, radio, main }: Screen): Placement {
  const docked = radio?.docked ? radio.box : null;
  const across = docked !== null && docked.width > width * 0.9;
  const floor = across ? docked.top : Infinity;

  let panel: Box;
  if (width < LARGE) {
    panel = { left: 0, top: view.top, width, height: Math.max(0, Math.min(view.top + view.height, floor) - view.top) };
  } else {
    const right = docked && !across ? docked.left - GAP : width - GAP;
    const left = Math.max(GAP, right - PANEL);
    const bottom = Math.min(height, view.top + view.height, floor) - GAP;
    panel = { left, top: TOP_BAR, width: right - left, height: Math.max(0, bottom - TOP_BAR) };
  }

  const corner = { left: width - BUTTON - 16, top: height - BUTTON - 16, width: BUTTON, height: BUTTON };
  let button = corner;
  if (radio && overlap(corner, radio.box)) {
    const above = { ...corner, top: radio.box.top - BUTTON - GAP };
    const beside = { ...corner, left: radio.box.left - BUTTON - GAP };
    button = above.top >= TOP_BAR ? above : beside.left >= 0 ? beside : corner;
  }

  const hidden = width < LARGE ? 0 : Math.max(0, main.left + main.width - panel.left);
  return {
    panel,
    button,
    shift: main.width - hidden >= MIN_MAIN ? hidden : 0,
    covers: radio !== null && !radio.docked,
  };
}
