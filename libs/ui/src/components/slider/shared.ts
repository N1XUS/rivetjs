import { getThumbPositionPercent, getValuePercent, sliderValues } from "@rivetjs/cdk/slider";
import type { SliderState } from "@rivetjs/cdk/slider";

import { sliderVariants } from "../../../styles/src/components/slider/index.ts";

/** The functions that give the class of each part. */
type SliderSlots = ReturnType<typeof sliderVariants>;

/** The classes of all parts, made once for the first slider of the page. */
let SLOTS: SliderSlots | undefined;
/** Gives the classes of all parts, and makes them the first time it is asked. */
export const slotsFor = (): SliderSlots => (SLOTS ??= sliderVariants({}));

/** Gives a part its classes, or `undefined` when it stands outside of a `Slider`. */
export const slotsOf = (state: SliderState | null | undefined): SliderSlots | undefined =>
  state ? slotsFor() : undefined;

/** From where to where the track is coloured, both 0 to 1. */
export type Range = [from: number, to: number];

/** Shares this close together count as one: decimal steps do not add up exactly. */
export const EPSILON = 1e-9;

/** The coloured part as it is seen: it follows a thumb also between two steps. */
export function fillRange(state: SliderState): Range {
  const count = sliderValues(state).length;
  const start = count > 1 ? getThumbPositionPercent(state, 0) : 0;
  const end = getThumbPositionPercent(state, count ? count - 1 : 0);
  return start <= end ? [start, end] : [end, start];
}

/** The coloured part by the values: while a thumb is pulled between two steps, the nearest one counts. */
export function valueRange(state: SliderState): Range {
  const values = sliderValues(state);
  return [
    values.length > 1 ? getValuePercent(state, values[0]!) : 0,
    getValuePercent(state, values[values.length - 1]!),
  ];
}

/** Whether the colour begins at the start of the track, whose rounded end is then coloured too. */
export function isFilledFromStart(state: SliderState): boolean {
  const [start, end] = fillRange(state);
  return sliderValues(state).length === 1 ? end - start > 0 : start <= EPSILON;
}

/** Whether the colour goes to the end of the track, whose rounded end is then coloured too. */
export function isFilledToEnd(state: SliderState): boolean {
  const [, end] = fillRange(state);
  return end >= 1 - EPSILON;
}
