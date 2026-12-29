import type { SpringValue } from "../../gestures/index.tsx";
import type { HomeCloser } from "../painter/types.ts";

/** A place on the root in pixels, from its top left corner. */
export type Spot = readonly [x: number, y: number];

/** What the house around the zoom decides and does. */
export interface HomeZoomOptions {
  /** Whether the app wants the house to be zoomed at all. */
  readonly isOn: () => boolean;
  /** Draws again, because something has changed. */
  onChange(): void;
  /** Two fingers came: ends whatever one of them was doing. */
  onGrab(): void;
  /** The picture was pinched smaller than the whole. `true`: something else came of it, so go back to 1. */
  onSmall(): boolean;
}

/** Brings the house closer: two fingers, a trackpad, keys, two taps. */
export interface HomeZoom {
  /** The springs of the zoom, to see whether one of them still moves. */
  readonly springs: readonly SpringValue[];
  /** Whether two fingers are on the picture. */
  readonly isHeld: boolean;
  /** How close it is going to be, 1 for the whole picture. */
  readonly goal: number;
  /** How the picture is zoomed at this moment. */
  now(): HomeCloser;
  /** Goes closer (above 1) or farther (below). The point `at` stays where it is, by default the middle. */
  by(factor: number, at?: Spot): void;
  /** Goes back to the whole picture. */
  reset(): void;
  /** Stops everything and lets go of the root. */
  destroy(): void;
}

/** The names of events with what hears them, so that all of them can be taken away again. */
export type Listeners = readonly (readonly [
  type: string,
  listener: EventListener,
  options?: AddEventListenerOptions,
])[];
