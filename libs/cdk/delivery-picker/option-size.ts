import { pairValue, reducesMotion } from "../gestures/index.tsx";
import type { DeliveryParts } from "./parts.ts";
import { optionColumns } from "./plan.ts";

const FIT = { stiffness: 320, damping: 32 };

/** Changes the options while their size goes along, see `createOptionSize`. */
export type OptionSize = ReturnType<typeof createOptionSize>;

/** What one look at the options says, in pixels. */
interface Measured {
  /** The height of the box around all options. */
  box: number;
  /** The height of one option; all are as high as each other. */
  option: number;
  /** How many rows the options stand in. */
  rows: number;
}

/**
 * How high one option is, and the room that is still missing (or too much) under all of them. This is layout, like the list of
 * `glide`: what comes after them, the edge of a card and the page go along.
 */
export function createOptionSize(parts: DeliveryParts) {
  /** Looked up once per flight, not for every frame of it. */
  let box: HTMLElement | null = null;
  let seen: HTMLElement[] = [];
  const size = pairValue([0, 0], {
    precision: () => 0.3,
    pose(height, room) {
      if (!box) return [];
      const styles = { height: `${height.toFixed(2)}px`, minHeight: "0px" };
      return [
        [box, { marginBottom: `${room.toFixed(2)}px` }],
        ...seen.map((label) => [label, styles] as const),
      ];
    },
  });

  /** Hands the size back to CSS once everything stands. */
  const clearStyles = (): void => {
    parts.get("options")?.style.removeProperty("margin-bottom");
    for (const { style } of parts.all("option")) {
      style.removeProperty("height");
      style.removeProperty("min-height");
    }
  };

  /** Looks up the elements, then measures how high they are now. */
  const measure = (): Measured => {
    box = parts.get("options");
    seen = parts.seenOptions();
    const columns = optionColumns(parts.all("option").length);
    return { box: heightOf(box), option: heightOf(seen[0]), rows: Math.ceil(seen.length / columns) };
  };

  return {
    /** Runs `change`, which may change words and the number of rows, and goes from the old height to the new one. */
    refit(change: () => void): void {
      if (!parts.get("options") || reducesMotion()) return change();
      const flight = size.isMoving ? { at: size.get(), speed: size.velocity() } : undefined;
      const old = measure();
      const [height, room] = flight?.at ?? [old.option, 0];
      const [heightSpeed, roomSpeed] = flight?.speed ?? [0, 0];
      // The page shows the last frame, the springs are a little further.
      const before = old.box + old.rows * (height - old.option);
      size.stop();
      clearStyles();
      change();

      const next = measure();
      const from = height || next.option;
      // Where the box begins if its rows are still as high as the old ones.
      const missing = before + room - (next.box + next.rows * (from - next.option));
      if (Math.abs(from - next.option) < 0.5 && Math.abs(missing) < 0.5) return;
      size.set(from, missing);
      const velocity = [heightSpeed, roomSpeed + (old.rows - next.rows) * heightSpeed] as const;
      size.to([next.option, 0], { velocity, ...FIT, onRest: clearStyles });
    },

    /** Stops the motion and removes the styles it wrote. */
    destroy(): void {
      size.stop();
      clearStyles();
    },
  };
}

/** Measures the height CSS gives an element, 0 for one that is missing. */
const heightOf = (element: HTMLElement | null | undefined): number =>
  element ? parseFloat(getComputedStyle(element).height) || 0 : 0;
