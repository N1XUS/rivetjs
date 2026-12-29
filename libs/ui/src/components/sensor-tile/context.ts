import type { SensorCurve, SensorLevel, SensorTime } from "@rivetjs/cdk/sensor-tile";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content, Ref } from "@rivetjs/runtime/jsx-runtime";

import type { SensorAlarm } from "./root-props.ts";
import type { HourLabel } from "./timeline.ts";

/** The sensor at the moment that is shown: now, or the one somebody reads. */
export interface SensorTileState {
  /** What was measured. Also during an alarm. */
  value: () => number | boolean | undefined;
  /** What `Value` says: the value in words, or the title of the alarm. */
  text: () => string;
  /** What `Note` says: the line under the value. */
  note: () => string;
  /** The limit the value has crossed, if any. */
  level: () => SensorLevel | undefined;
  /** The moment, in milliseconds since 1970. */
  at: () => number;
  /** Whether it is an earlier moment that somebody reads. */
  isReading: () => boolean;
  /** What is wrong, as the app gave it. */
  alarm: () => SensorAlarm | undefined;
  /** The action of the alarm was asked and has not answered yet. */
  isAsked: () => boolean;
  /** The action of the alarm was asked, and nothing came back. */
  isUnanswered: () => boolean;
  /** Does what a press on the button of the alarm does. */
  act: () => void;
  /** The tile as we draw it, as without a function. */
  defaultChildren: () => Content;
}

/** What the tile shows in its first picture. From then on the cdk writes it. */
export interface FirstPicture {
  /** The large words of the tile. */
  value: string;
  /** The line under the value. */
  note: string;
  /** The same as `value` and its time, for a screen reader. */
  text: string;
  /** The limit the value has crossed. */
  level?: SensorLevel;
  /** The limit the note speaks of. */
  noteLevel?: SensorLevel;
  /** Whether an alarm has brought the tile forward. */
  isRaised: boolean;
  /** Whether water stands in the tile. */
  isFlooded: boolean;
  /** How far from the top the line ends, 0 to 1. */
  y: number | undefined;
}

/** What the root shares with its parts, more than an app gets. */
export interface SensorTileContextValue {
  /** The sensor and what can be done with it, open to apps. */
  tile: SensorTileState;
  /** Where or what the sensor is. */
  name: () => string;
  /** Whether it draws a line. Something that is on or off has marks. */
  hasLine: boolean;
  /** The line and its colors, for a sensor with a history. */
  curve: () => SensorCurve | undefined;
  /** Heights of the marks in pixels, one per slot. */
  heights: () => number[];
  /** The hours that are written under the plot. */
  hours: () => HourLabel[];
  /** What a part starts with. From then on the cdk writes. */
  start: () => FirstPicture;
  /** Words on the button of the alarm. */
  action: () => string;
  /** Holds the words on the button, which turn into "Try again". */
  button: Ref<HTMLSpanElement>;
}

export const SensorTileContext = createContext<SensorTileContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useTile = (part: string): SensorTileContextValue => {
  const context = useContext(SensorTileContext);
  if (!context) throw new Error(`${part} outside SensorTile`);
  return context;
};

/** The sensor and what can be done with it, for a component of yours in the tile. */
export const useSensorTile = (): SensorTileState => useTile("useSensorTile").tile;

/** What a group shares with the tiles in it. */
export interface SensorGroup {
  /** The moment the tiles end at. */
  readonly now: number;
  /** How far the tiles go back, in milliseconds. */
  readonly span?: number;
  /** Where the home is, for the hours. */
  readonly timeZone?: string;
  /** The moment that is read on all of them. */
  time: SensorTime;
  /** Whether somebody reads: tiles that still sleep join then. */
  isReading: () => boolean;
}

export const GroupContext = createContext<SensorGroup | null>(null);
