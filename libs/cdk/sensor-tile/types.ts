import type { Gesture } from "../gestures/index.tsx";
import type { SensorLevel } from "./limits.ts";
import type { SensorTime } from "./time.ts";

/** What a tile says at one moment, in the two places for words. */
export interface SensorWords {
  /** The large words: the value, or the title of an alarm. */
  value: string;
  /** The line under the value. */
  note: string;
  /** The limit the value has crossed, for its color. */
  level?: SensorLevel;
  /** The same for the note, which may speak of another moment. */
  noteLevel?: SensorLevel;
}

/** The words of a moment, seen and spoken. */
export interface SpokenWords extends SensorWords {
  /** The same in one sentence, for a screen reader. */
  text: string;
}

/** What the tile says now, and at which moment. */
export interface SensorView extends SpokenWords {
  /** Share of the time, `null` when it is now. */
  share: number | null;
}

/** What an app passes to `attachSensorTile`: how to draw and say each moment, and the alarm. */
export interface SensorTileOptions {
  /** Shared by the tiles that go back together. */
  time: SensorTime;
  /** Height of the line at a share of the time, from the top, 0 to 1. */
  y?: (share: number) => number | undefined;
  /** Heights of the marks in pixels, one per slot. */
  marks?: readonly number[];
  /** What the tile says at an earlier moment. */
  words: (share: number) => SpokenWords;
  /** What the tile says now, at rest or during an alarm. */
  rest: () => SpokenWords;
  /** The alarm is on: the tile comes forward and cannot be read. */
  isRaised?: boolean;
  /** Whether water stands in the tile. */
  isFlooded?: boolean;
  /** Share of the time at the finger, `null` when it is now again. Called for the tile that is held. */
  onScrub?: (share: number | null) => void;
  /** Called with everything the tile says, for words of the app. */
  onView?: (view: SensorView) => void;
}

/** Drives an attached tile, and lets go of it. */
export interface SensorTileController extends Gesture {
  /** Takes the `input` event of the range input: a key moved it. */
  input(): void;
  /** Takes the `keydown` event of the range input: Escape ends reading. */
  key(event: KeyboardEvent): void;
  /** Ends reading by keys once the focus has left. */
  blur(): void;
  /** Reads everything again after data, words or the alarm changed. */
  refresh(): void;
}
