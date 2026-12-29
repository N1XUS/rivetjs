import type { Gesture } from "../gestures/index.tsx";

/** What is being read: one point, or two that are compared. */
export interface ScrubReading {
  /** The point being read. With two fingers the later one. */
  index: number;
  /** The earlier point of two that are compared. */
  from?: number;
}

/** A point of the line, as a part of the box. */
export interface ScrubPlace {
  /** From the left edge, 0, to the right one, 1. */
  x: number;
  /** From the top edge, 0, to the bottom one, 1. */
  y: number;
}

/** What an app passes to `attachScrubChart` to have its line read. */
export interface ScrubChartOptions {
  /** Where the points are in the box: `0, 0` is top left, `1, 1` bottom right. In the order of x. Read on every move. */
  points: readonly ScrubPlace[];
  /** Turns off the haptic tick at each point. */
  isSilent?: boolean;
  /** Called once per point, with `null` when nobody reads any more. */
  onScrub?: (reading: ScrubReading | null) => void;
  /** What a screen reader hears for a reading. */
  valueText: (reading: ScrubReading) => string;
}

/** Drives an attached chart from code, and lets go of it. */
export interface ScrubChartController extends Gesture {
  /** What is being read right now, `null` when nobody reads. */
  readonly reading: ScrubReading | null;
  /** Takes `pointermove` and `pointerleave` of a mouse over the plot. */
  hover(event: PointerEvent): void;
  /** Takes `keydown` of the range input: Shift compares, Escape ends. */
  key(event: KeyboardEvent): void;
  /** Takes `input` of the range input and reads the point it stands on. */
  input(event?: Event): void;
  /** Takes `blur` of the range input, which ends a reading with keys. */
  blur(): void;
  /** Call it after the data changed. It ends a reading. */
  refresh(): void;
}
