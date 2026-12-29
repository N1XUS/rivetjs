import { clamp, springValue } from "../gestures/index.tsx";
import type { SlideBar } from "./bar.ts";
import { shift } from "./thumb-pose.ts";
import type { Styled } from "./thumb-pose.ts";

/** The bar that closes to a circle while it waits, and opens again for the answer. */
export interface SlideCircle {
  /** Closes the bar to a circle. */
  close(): void;
  /** Opens it as far as the answer needs. */
  openForResult(): void;
  /** Opens it to the full bar. */
  open(onRest?: () => void): void;
  /** Forgets how much room the last answer took. */
  empty(): void;
  /** Reads how much room the answer needs. While there is none the bar is a circle. */
  measure(hasAnswer: boolean): void;
  /** Goes to what was measured last, at once. */
  jump(): void;
  /** Stays as it is, for good. */
  stop(): void;
}

/**
 * Creates the two halves of the bar. Each one is a still window with a full bar behind it, and the two bars slide to the middle. So
 * the width never changes and the browser only moves layers.
 */
export function createCircle(bar: SlideBar): SlideCircle {
  const halves = [...bar.root.querySelectorAll<HTMLElement>("[data-slide-half] > *")];
  /** How closed the bar is with the answer in it: 0 is the full bar, 1 is a circle. */
  let opened = 0;
  /** How far the mark goes aside for the words of the answer. */
  let aside = 0;

  /** Says how the halves and the answer stand. `value` goes from 0, the full bar, to 1, a circle. */
  const pose = (value: number): Styled[] => {
    const { result, resultLabel } = bar.parts;
    const way = ((bar.width - bar.height) / 2) * value;
    const share = opened < 1 ? clamp((1 - value) / (1 - opened), 0, 1.2) : 0;
    const parts: Styled[] = [
      [halves[0]!, { transform: shift(way) }],
      [halves[1]!, { transform: shift(-way) }],
    ];
    if (result) parts.push([result, { transform: shift(bar.sign * aside * (1 - share)) }]);
    if (resultLabel) parts.push([resultLabel, { opacity: clamp((share - 0.3) / 0.5, 0, 1) }]);
    return parts;
  };
  const spring = springValue(0, { precision: 0.01, pose });

  const circle: SlideCircle = {
    close: () => spring.to(1, { stiffness: 260, damping: 30 }),
    openForResult: () => spring.to(opened, { stiffness: 230, damping: 21 }),
    open: (onRest) => spring.to(0, { stiffness: 260, damping: 30, onRest }),
    empty() {
      opened = 1;
    },
    measure(hasAnswer) {
      const { width, height } = bar;
      const { result, resultLabel } = bar.parts;
      const gap = result ? parseFloat(getComputedStyle(result).columnGap) || 0 : 0;
      // Words alone stand in the middle from the start.
      aside = resultLabel?.previousElementSibling ? (resultLabel.offsetWidth + gap) / 2 : 0;
      const wide = result ? Math.min(width, result.offsetWidth + height * 0.75) : height;
      opened = hasAnswer ? 1 - (wide - height) / Math.max(1, width - height) : 1;
    },
    jump: () => spring.set(opened),
    stop: () => spring.stop(),
  };
  return circle;
}
