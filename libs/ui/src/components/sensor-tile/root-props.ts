import type { SensorEvent, SensorHistory, SensorLimit } from "@rivetjs/cdk/sensor-tile";

import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { SensorTileState } from "./context.ts";
import type { SensorTileLabels } from "./labels.ts";

/** Something is wrong, and what can be done about it. */
export interface SensorAlarm {
  /** Stands in place of the value: "Water!". */
  title: string;
  /** Stands under the title: "On the floor since 15:10". */
  text?: string;
  /** Water rises in the tile, any other alarm only brings it forward. @default "other" */
  kind?: "water" | "other";
  /** The one thing to do: "Close the valve". Without it there is no button. */
  action?: string;
  /** Somebody asked for it already: here or on another phone. */
  isAsked?: boolean;
  /** It was asked and nothing came back. */
  isUnanswered?: boolean;
  /** The danger is over, the tile still says so: the water sinks and the button goes. */
  isOver?: boolean;
}

/** What an app passes to `SensorTile`: what was measured, how to say it, and an alarm. */
export interface SensorTileRootProps extends ElementProps<"div"> {
  /** Where or what it is: "Bedroom". */
  name: string;
  /** Its values: points in the order of time, or a function that knows the value of any moment. */
  history?: SensorHistory;
  /** Instead of `history`, for something that is on or off: from when to when it was on. */
  events?: readonly SensorEvent[];
  /** What it says now, when it is newer than the history. */
  value?: number | boolean;
  /** The moment the tile ends at, in milliseconds since 1970. @default the one of the group, or the last point of `history` */
  now?: number;
  /** How far it goes back, in milliseconds. @default 24 hours */
  span?: number;
  /** Where the home is: `"Europe/Kyiv"`. @default "UTC" */
  timeZone?: string;
  /** Lowest and highest value of the picture. @default what the values need */
  range?: readonly [low: number, high: number];
  /** Between which values the pale band behind the line is. */
  comfort?: readonly [low: number, high: number];
  /** From where on a value is a warning or a danger, on which side, and its words. */
  limits?: readonly SensorLimit[];
  /** How a number is written: `{ style: "unit", unit: "celsius" }`. */
  formatOptions?: Intl.NumberFormatOptions;
  /** Your own words for a value, in place of `formatOptions`. */
  valueText?: (value: number | boolean) => string;
  /** Stands under the value at rest. @default the worst moment, or when it was last on */
  note?: string;
  /** Something is wrong: the tile comes forward. */
  alarm?: SensorAlarm;
  /** The button of the alarm. While a promise is open the tile says it was asked; if it fails, that nobody answered. */
  onAlarmAction?: () => unknown;
  /** The moment somebody reads on this tile, `null` when it is now again. */
  onScrub?: (at: number | null) => void;
  /** Language of numbers and times. @default the nearest I18nProvider */
  locale?: string;
  /** Words in another language, only those you want to change. */
  labels?: Partial<SensorTileLabels>;
  /**
   * Pieces of yours over ours: `SensorTile.Extra` with an icon or a battery. A function draws the tile itself, from its parts and pieces of
   * yours.
   */
  children?: PartChildren<SensorTileState>;
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "alarm",
  "children",
  "class",
  "comfort",
  "events",
  "formatOptions",
  "history",
  "labels",
  "limits",
  "locale",
  "name",
  "note",
  "now",
  "onAlarmAction",
  "onPointerDown",
  "onScrub",
  "range",
  "ref",
  "span",
  "timeZone",
  "value",
  "valueText",
] as const;

/** The props of the root that its helpers read, each one live. */
export type OwnProps = Pick<SensorTileRootProps, (typeof OWN_PROPS)[number]>;
