import { directionOf } from "../gestures/index.tsx";
import type { Moves } from "./moves.ts";
import type { EndIndex, GraphParts } from "./parts.ts";
import type { RangeState } from "./range-state.ts";
import { pageKey } from "../keys/big-step.ts";
import { reachOf, stepFrom } from "./shelf.ts";

const KEYS = { stiffness: 420, damping: 40 };
/** Steps of PageUp, PageDown and Shift with an arrow. */
const PAGE = 4;

/** Moves a handle with the keys on its native slider, or with a screen reader that sets the slider. */
export function createSliderKeys({ root, sliders }: GraphParts, state: RangeState, moves: Moves) {
  /** Moves one handle by so many steps, but not past the other one. */
  const stepBy = (end: EndIndex, steps: number): void => {
    const { goal, shelf } = state;
    const isExact: [boolean, boolean] = [...state.isExact];
    isExact[end] = false;
    const price = reachOf(end, stepFrom(goal[end], steps, shelf), goal[1 - end]!, shelf);
    moves.go(end ? [goal[0], price] : [price, goal[1]], KEYS, isExact);
  };

  return {
    /** Takes a key on a slider, if it is one that moves a handle. */
    press(end: EndIndex, event: KeyboardEvent): void {
      const forward = directionOf(root);
      // More steps than there are: it stops at the end of the scale.
      const all = state.shelf.max - state.shelf.min;
      const steps: Record<string, number> = {
        ArrowRight: forward,
        ArrowLeft: -forward,
        ArrowUp: 1,
        ArrowDown: -1,
        PageUp: PAGE,
        PageDown: -PAGE,
        End: all,
        Home: -all,
      };
      const by = steps[pageKey(event, forward)];
      if (by === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      stepBy(end, by);
    },

    /** Follows a slider that a screen reader has set. Less than a step counts as a whole one. */
    slide(end: EndIndex): void {
      const way = sliders[end]!.valueAsNumber - state.goal[end];
      if (!way) return;
      const isPart = Math.abs(way) < state.shelf.step;
      stepBy(end, isPart ? Math.sign(way) : Math.trunc(way / state.shelf.step));
    },
  };
}

/** What `createSliderKeys` gives back, for the events of the page. */
export type SliderKeys = ReturnType<typeof createSliderKeys>;
