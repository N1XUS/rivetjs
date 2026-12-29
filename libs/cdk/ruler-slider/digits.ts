import { clamp } from "../gestures/index.tsx";
import { changesAtOnce, openStage, writeText } from "../text-transition/stage.ts";
import type { Stage } from "../text-transition/stage.ts";
import { createDigitColumns } from "./digit-columns.ts";
import type { DigitColumns } from "./digit-columns.ts";

/** Digits geared to the ruler: between two marks each digit that differs is as far on as the finger is. */
export interface GearedDigits {
  /** Shows a place on the ruler, in marks: `2.5` is halfway between the third and the fourth. */
  show(position: number): void;
  /** At rest: only the text is left. */
  close(): void;
}

/** The texts the digits go through. */
export interface GearedTexts {
  /** How many marks come after the first one. */
  steps(): number;
  /** What the number says at a mark. */
  textAt(index: number): string;
}

/** The digits stand still while the needle is this near to a mark, so a value can be read while the ruler moves slowly. */
const STILL = 0.2;
/** Digits that come and go fade at the upper and the lower edge. */
const LAYER =
  ";direction:ltr;white-space:pre;overflow-y:clip;mask:linear-gradient(transparent, #000 14%, #000 86%, transparent)";

/** How far the digits are turned at a place between two marks: still at both ends, and soft in between. */
const turnAt = (position: number): number => {
  const f = clamp((position - Math.floor(position) - STILL) / (1 - 2 * STILL), 0, 1);
  return f * f * (3 - 2 * f);
};

/**
 * Turns the digits of `number` with the ruler. `rollNumber` cannot do this, it rolls to a target in its own time. The element keeps its
 * text; the moving digits are on a layer above it that is gone at rest. `group` is number and unit, centred: it keeps its middle.
 */
export function gearedDigits(number: HTMLElement, group: HTMLElement, options: GearedTexts): GearedDigits {
  let stage: Stage | undefined;
  let columns: DigitColumns | undefined;
  /** The mark whose digits are in the columns, with the ones of the next mark. */
  let lower = -1;
  /** The mark whose text the element has. */
  let written = -1;

  /** The columns to draw in, `undefined` when texts have to change at once. */
  const open = (): DigitColumns | undefined => {
    if (stage) return columns;
    if (changesAtOnce(number)) return undefined;
    stage = openStage(number);
    stage.node.style.cssText += LAYER;
    columns = createDigitColumns(stage.node);
    lower = -1;
    // The characters of the ends are most likely all there are, so nothing is measured while it moves.
    columns.learn(`0123456789${options.textAt(0)}${options.textAt(options.steps())}`);
    return columns;
  };

  const self: GearedDigits = {
    show(position) {
      const steps = options.steps();
      const at = clamp(position, 0, steps);
      const nearest = Math.round(at);
      const digits = open();
      if (!digits) {
        writeText(number, options.textAt(nearest));
        return;
      }
      const index = Math.min(Math.floor(at), Math.max(0, steps - 1));
      if (index !== lower) {
        lower = index;
        digits.setTexts(options.textAt(index), options.textAt(Math.min(steps, index + 1)));
        written = -1;
      }
      const share = at - index >= 1 ? 1 : turnAt(at);
      digits.turn(share);
      if (written !== nearest) {
        written = nearest;
        writeText(number, options.textAt(nearest));
      }
      // The text under the layer has the width of the nearest mark: half of the rest is what the middle is off by.
      const [from, to] = [digits.widthOf(0), digits.widthOf(1)];
      const off = (from + (to - from) * share - (nearest === index ? from : to)) / 2;
      group.style.transform = off ? `translate3d(${off}px, 0, 0)` : "";
    },
    close() {
      stage?.close();
      stage = undefined;
      group.style.transform = "";
    },
  };
  return self;
}
