import { animateAfter, reducesMotion } from "../gestures/index.tsx";
import { pieceOf } from "./parts.ts";
import type { DeliveryParts } from "./parts.ts";

/** The words of the old choice are away by then. */
const WAIT = 55;
const SLIDE = 200;

/** Name and detail of the options move to their new places when one of them takes a line more or less. */
export function createOptionLines(parts: DeliveryParts) {
  const slides = new WeakMap<HTMLElement, Animation>();

  /** Lets a line slide from where it stood in its tile to where it stands now. */
  const slide = (line: HTMLElement, way: number): void => {
    if (Math.abs(way) < 0.5) return;
    const frames = [{ translate: `0 ${way.toFixed(2)}px` }, { translate: "0 0" }];
    const animation = animateAfter(line, WAIT, frames, {
      duration: SLIDE,
      easing: "cubic-bezier(0.2, 0, 0, 1)",
    });
    slides.set(line, animation);
  };

  return {
    /** Runs `change` and takes the lines along that are on the page before it. */
    moveAlong(change: () => void): void {
      if (reducesMotion()) return change();
      const lines = parts
        .seenOptions()
        .flatMap((label) => [pieceOf(label, "name"), pieceOf(label, "detail")])
        .filter((line) => line !== null);
      const before = lines.map(topInOption);
      for (const line of lines) slides.get(line)?.cancel();
      change();
      lines.forEach((line, i) => slide(line, before[i]! - topInOption(line)));
    },
  };
}

/** Measures how far below the edge of its option a line stands. */
const topInOption = (line: HTMLElement): number =>
  line.getBoundingClientRect().top - line.closest("[data-delivery-option]")!.getBoundingClientRect().top;
