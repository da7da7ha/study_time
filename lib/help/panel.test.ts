import { describe, expect, it } from "vitest";
import { helpOpen, nextFocus, place, type Box, type Screen } from "./panel";

describe("helpOpen", () => {
  it("opens with the button and closes with X or Escape", () => {
    expect(helpOpen(false, { type: "open" })).toBe(true);
    expect(helpOpen(true, { type: "close" })).toBe(false);
    expect(helpOpen(true, { type: "escape", dialogOpen: false })).toBe(false);
    expect(helpOpen(false, { type: "escape", dialogOpen: false })).toBe(false);
  });

  it("leaves Escape to a dialog that is open above it", () => {
    expect(helpOpen(true, { type: "escape", dialogOpen: true })).toBe(true);
  });

  it("closes on a click outside, but only on large screens and not on the radio or the top bar", () => {
    expect(helpOpen(true, { type: "press", large: true, on: "page" })).toBe(false);
    for (const on of ["help", "radio", "bar"] as const) expect(helpOpen(true, { type: "press", large: true, on })).toBe(true);
    expect(helpOpen(true, { type: "press", large: false, on: "page" })).toBe(true);
  });
});

describe("nextFocus", () => {
  it("loops inside the panel and leaves the steps in between to the browser", () => {
    expect(nextFocus(3, 2, false)).toBe(0);
    expect(nextFocus(3, 0, true)).toBe(2);
    expect(nextFocus(3, 1, false)).toBeNull();
    expect(nextFocus(3, 1, true)).toBeNull();
  });

  it("comes back in when the focus is elsewhere", () => {
    expect(nextFocus(3, -1, false)).toBe(0);
    expect(nextFocus(3, -1, true)).toBe(2);
    expect(nextFocus(0, -1, false)).toBeNull();
  });
});

const box = (left: number, top: number, width: number, height: number): Box => ({ left, top, width, height });
const apart = (a: Box, b: Box) =>
  a.left + a.width <= b.left || b.left + b.width <= a.left || a.top + a.height <= b.top || b.top + b.height <= a.top;

describe("place", () => {
  const screen = (width: number, height: number, more: Partial<Screen> = {}): Screen => ({
    width, height, view: { top: 0, height }, radio: null, main: box(10, 64, width - 20, height - 74), ...more,
  });
  const docked = (width: number, height: number, tall = 300) => ({ box: box(0, height - tall, width, tall), docked: true });

  it("fills a phone, and follows the keyboard", () => {
    expect(place(screen(375, 812)).panel).toEqual(box(0, 0, 375, 812));
    expect(place(screen(375, 812, { view: { top: 20, height: 450 } })).panel).toEqual(box(0, 20, 375, 450));
  });

  it("stops above a docked radio", () => {
    expect(place(screen(375, 812, { radio: docked(375, 812) })).panel).toEqual(box(0, 0, 375, 512));
    expect(place(screen(375, 812, { radio: docked(375, 812), view: { top: 0, height: 450 } })).panel.height).toBe(450);
  });

  it("is a tall panel on the right of a large screen, under the top bar", () => {
    expect(place(screen(1440, 900)).panel).toEqual(box(990, 64, 440, 826));
  });

  it("never touches the radio, panel or button, wherever the radio is", () => {
    for (const [w, h] of [[320, 640], [375, 812], [768, 1024], [1024, 768], [1248, 720], [1440, 900], [1920, 1080]]) {
      const radios = w < 1248 ? [docked(w, h), docked(w, h, 420)] : [{ box: box(w - 366, 64, 356, 340), docked: true }, { box: box(w - 372, h - 320, 352, 300), docked: true }];
      for (const radio of radios) {
        const { panel, button, covers } = place(screen(w, h, { radio }));
        expect(covers).toBe(false);
        expect(apart(panel, radio.box), `panel ${w}x${h}`).toBe(true);
        expect(apart(button, radio.box), `button ${w}x${h}`).toBe(true);
        expect(panel.left).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("says when it has to cover the radio: short screens, where the radio is part of the page", () => {
    expect(place(screen(375, 560, { radio: { box: box(0, 700, 375, 300), docked: false } })).covers).toBe(true);
  });

  it("moves the page aside only when enough of it stays", () => {
    const radio = { box: box(1074, 64, 356, 340), docked: true };
    expect(place(screen(1440, 900, { radio, main: box(294, 66, 766, 820) })).shift).toBe(436);
    const small = { box: box(882, 64, 356, 340), docked: true };
    expect(place(screen(1248, 720, { radio: small, main: box(294, 66, 574, 640) })).shift).toBe(0);
    expect(place(screen(375, 812)).shift).toBe(0);
  });
});
