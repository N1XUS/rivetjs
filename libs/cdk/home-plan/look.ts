import { clamp, reducesMotion } from "../gestures/index.tsx";
import { homePaint, isDark, mixPaint } from "./colors.ts";
import type { Paint } from "./colors.ts";
import { smooth } from "./numbers.ts";
import { createPageColors } from "./page-colors.ts";

/** How long one look takes to turn into another, in ms: as long as the card fades. */
const RELOOK = 260;

/** The colors of a home as the page gives them. A change of theme is a fade, together with the card. */
export interface HomeLook {
  /** Reads the colors again. Also writes `data-tone` and `data-floor-tone`. */
  read(): void;
  /** The colors at this moment. */
  now(): Paint;
  /** Whether one look is still turning into another. */
  readonly isChanging: boolean;
}

/** A look on its way to another one. */
interface Fade {
  /** The colors the fade began with. */
  from: Paint;
  /** The colors the fade ends with. */
  to: Paint;
  /** The time when the fade began, in ms. */
  start: number;
}

/** Creates the look of one home. Nothing is read before the first `read`. */
export function createHomeLook(root: HTMLElement, canvas: HTMLElement): HomeLook {
  const view = root.ownerDocument.defaultView!;
  const colors = createPageColors(root, canvas);
  let paint: Paint | undefined;
  let fade: Fade | undefined;
  let last = "";

  const look: HomeLook = {
    read() {
      const card = colors.card();
      const next = homePaint(card, {
        floor: colors.read("floor"),
        walls: colors.read("walls"),
        furniture: colors.read("furniture"),
        light: colors.read("light"),
      });
      // Words on a card of your own color must stay readable, whatever the theme of the page.
      root.dataset.tone = isDark(card) ? "dark" : "light";
      root.dataset.floorTone = isDark(next.floor) ? "dark" : "light";
      const all = JSON.stringify(next);
      if (all === last) return;
      last = all;
      fade = undefined;
      if (paint && !reducesMotion()) fade = { from: paint, to: next, start: view.performance.now() };
      else paint = next;
    },
    now() {
      if (!fade) return paint!;
      const share = clamp((view.performance.now() - fade.start) / RELOOK, 0, 1);
      if (share < 1) return (paint = mixPaint(fade.from, fade.to, smooth(share)));
      paint = fade.to;
      fade = undefined;
      return paint;
    },
    get isChanging() {
      return fade !== undefined;
    },
  };
  return look;
}
