import { reducesMotion, springValue } from "../gestures/index.tsx";
import type { SpringValue } from "../gestures/index.tsx";
import type { Turns } from "./turns.ts";

const RISE = { stiffness: 240, damping: 26 };

/** The variable that says how high a column is: that of the price, or that of the old one. */
type Share = "--share" | "--old-share";

/** How a column changes, with heights from 0 to 1. */
interface ColumnChange {
  /** The variable CSS reads the height from. */
  name: Share;
  /** How high the column stood in the view before. */
  from: number;
  /** How high the column stands in the new view. */
  to: number;
  /** How many ms it waits before it moves. */
  wait: number;
}

/** The columns over the days. They are as high as the whole well and pushed down, so nothing is laid out per frame. */
export function createColumns(turns: Turns) {
  const heights = new WeakMap<HTMLElement, SpringValue>();

  /** Finds the spring of a column, or makes it with the first change: what stands there is what was before it. */
  const heightOf = (column: HTMLElement, from: number): SpringValue => {
    const known = heights.get(column);
    if (known) return known;
    const height = springValue(from, {
      precision: 0.004,
      pose: (at) => [[column, { transform: `translate3d(0, ${((1 - at) * 100).toFixed(2)}%, 0)` }]],
    });
    heights.set(column, height);
    return height;
  };

  return {
    /** Lets a column rise or sink to its new height when its turn comes. */
    move(column: HTMLElement | null, { name, from, to, wait }: ColumnChange): void {
      if (!column || from === to) return;
      const height = heightOf(column, from);
      turns.run(column, wait, () => {
        column.style.setProperty(name, String(to));
        height.to(to, { ...RISE, onRest: () => (column.style.transform = "") });
      });
    },

    /**
     * Shows the pale column of an old price. It stands behind the other one and is there at once when that one sinks: rising, it would
     * shine through.
     */
    uncover(column: HTMLElement | null, to: number, wait: number): void {
      if (!column) return;
      turns.run(column, wait, () => {
        column.style.setProperty("--old-share", String(to));
        heights.get(column)?.set(to);
        column.style.transform = "";
        if (reducesMotion()) return;
        column.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
      });
    },
  };
}
