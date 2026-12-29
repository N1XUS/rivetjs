import { tick } from "@rivetjs/cdk/gestures";
import {
  isSliderDisabled,
  setThumbDragging,
  setThumbValue,
  sliderMax,
  sliderMin,
  sliderValues,
} from "@rivetjs/cdk/slider";
import type { SliderState } from "@rivetjs/cdk/slider";
import { batch, untrack } from "@rivetjs/reactivity";

import type { Cell } from "./context.ts";

/** Turned off from less than this, "back on" means `onValue`: nobody wants 3% again. */
const DIM = 0.05;

/** What a tap and the keys do to a cell with `tap="toggle"`. */
export interface Toggle {
  /** Keeps the value as the one to come back to, unless it is next to nothing. */
  remember: () => void;
  /** Turns the cell off, or back to what it was. Asks again when the device did not answer. */
  press: () => void;
  /** Goes to the next whole step up (`1`) or down (`-1`), also from a value in between. */
  stepBy: (step: number, way: number) => void;
}

/** Turns a cell off and on, and remembers what it was. */
export function createToggle(state: SliderState, cell: Cell): Toggle {
  let back: number | undefined;

  /** Keeps the value to come back to, unless the cell is nearly off. */
  const remember = (): void => {
    const now = valueOf(state);
    const min = sliderMin(state);
    if (now - min > DIM * (sliderMax(state) - min)) back = now;
  };

  /** What a tap does: ask again, turn on, or turn off. */
  const press = (): void =>
    untrack(() => {
      if (isSliderDisabled(state)) return;
      tick(8);
      const retry = cell.face() === "unanswered" ? cell.retry() : undefined;
      if (retry) return retry();
      const min = sliderMin(state);
      if (valueOf(state) <= min) return putValue(state, back ?? cell.onValue() ?? sliderMax(state));
      remember();
      putValue(state, min);
    });

  /** What an arrow key does with a `keyStep`: so many steps up, or down when `way` is negative. */
  const stepBy = (step: number, way: number): void => {
    putValue(
      state,
      untrack(() => {
        const min = sliderMin(state);
        return min + Math.round((valueOf(state) - min) / step + way) * step;
      }),
    );
    remember();
  };

  return { remember, press, stepBy };
}

/** The value of the only thumb, without following it. */
const valueOf = (state: SliderState): number => untrack(() => sliderValues(state)[0]!);

/** Sets a value as a finished drag does. In one step: nobody sees it "dragging", or the words would change at once. */
const putValue = (state: SliderState, next: number): void =>
  batch(() => {
    setThumbDragging(state, 0, true);
    setThumbValue(state, 0, next);
    setThumbDragging(state, 0, false);
  });
