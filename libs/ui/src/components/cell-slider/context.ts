import type { DeviceFace } from "@rivetjs/cdk/device";
import { clamp } from "@rivetjs/cdk/gestures";
import { getThumbPositionPercent, sliderMax, sliderMin } from "@rivetjs/cdk/slider";
import type { SliderState } from "@rivetjs/cdk/slider";
import { createContext } from "@rivetjs/reactivity";

import type { CellSliderVariants } from "../../../styles/src/components/cell-slider/index.ts";
import { cellSliderVariants } from "../../../styles/src/components/cell-slider/index.ts";

/** A cell that is more than a slider: it is grabbed anywhere, or a device stands behind it. */
export interface Cell {
  /** A tap turns it off and back on. */
  isToggle: boolean;
  /** The app says what was asked of a device, or that it did not answer. */
  hasDevice: boolean;
  /** Where a tap turns it on when nothing is known of before. */
  onValue: () => number | undefined;
  /** How far an arrow key goes. Without it the slider goes by its own step. */
  keyStep: () => number | undefined;
  /** What is true, as a value of the slider. */
  truth: () => number;
  /** Whether the device is fine, was asked for something, or did not answer. */
  face: () => DeviceFace;
  /** Asks the device again, when the app can do that. */
  retry: () => (() => void) | undefined;
  /** Letters of the label, when it is a text: the pill then stays clear of them. */
  letters: number;
}

/** What the root shares with its parts. Empty for parts that stand outside of a `CellSlider`. */
export interface CellSliderContext {
  /** Set inside of a `CellSlider`. */
  inCell?: true;
  /** Only with `tap="toggle"`, `asked` or `isUnanswered`. */
  cell?: Cell;
  /** The colour of the cell: white with a shadow, or grey on a white card. */
  variant?: CellSliderVariants["variant"];
}

/** Connects the root with the track, the words and the icon inside. */
export const CellSliderContext = createContext<CellSliderContext>({});

/** The functions that give the class of each part. */
type CellSliderSlots = ReturnType<typeof cellSliderVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, CellSliderSlots> = {};

/** Gives a part its classes for the look of the cell around it. */
export const slotsOf = ({ variant }: CellSliderContext): CellSliderSlots =>
  (SLOTS[String(variant)] ??= cellSliderVariants({ variant }));

/** The two places of a cell, as variables for its stylesheet. */
export interface Levels {
  /** Where the pill stands, 0 to 1. */
  "--cell-slider-level": string;
  /** Up to where the cell is full, 0 to 1. */
  "--cell-slider-true": string;
}

/**
 * Where the cell stands and what is true. Unless an answer is awaited these are one place, also between two steps: the pill
 * follows the finger there, and the fill goes with it.
 */
export const levelsOf = (state: SliderState, cell: Cell): Levels => {
  const level = getThumbPositionPercent(state, 0);
  const truth = cell.face() === "asked" ? shareOf(state, cell.truth()) : level;
  return { "--cell-slider-level": level.toFixed(4), "--cell-slider-true": truth.toFixed(4) };
};

/** How far a value is on its way from the smallest to the largest, 0 to 1. */
const shareOf = (state: SliderState, value: number): number => {
  const min = sliderMin(state);
  return clamp((value - min) / (sliderMax(state) - min || 1), 0, 1);
};
