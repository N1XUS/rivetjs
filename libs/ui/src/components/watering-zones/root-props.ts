import type { HomePlanShape } from "@rivetjs/cdk/home-plan";

import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { HomeMapColors } from "../home-plan/home-map.tsx";
import type { WateringZonesState } from "./context.ts";
import type { EveningProps } from "./evening.ts";
import type { FormatProps } from "./formats.ts";
import type { WateringZonesLabels } from "./labels.ts";
import type { Limit, LimitName } from "./limits.ts";

/** What an app passes to `WateringZones`: the evening, the garden, and what to do when something is changed or pressed. */
export interface WateringZonesRootProps extends EveningProps, FormatProps, ElementProps<"div"> {
  /** A home with a `garden` whose zones have the same ids. Left out, there is no map. */
  plan?: HomePlanShape;
  /** Colors of the map, all others are derived from them. */
  colors?: HomeMapColors;
  /** Start, or go on after a stop. While a returned promise is open the button is pale; if it fails, the controller did not answer. */
  onStart?: () => unknown;
  /** Called when the water should stop. May return a promise, as `onStart`. */
  onStop?: () => unknown;
  /** Called by the button of an evening that is skipped. */
  onWaterAnyway?: () => unknown;
  /** The most minutes of a zone. @default 30 */
  maxMinutes?: number;
  /** How far the steppers of the settings go. @default season 0.1 to 2, the pauses to 60 minutes */
  limits?: Partial<Record<LimitName, Limit>>;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<WateringZonesLabels>;
  /** The parts, in your order, with pieces of yours. @default Stage, Sentence, Timeline, Actions */
  children?: PartChildren<WateringZonesState>;
}

/** The props the root reads itself. All others go to its element. */
export const OWN_PROPS = [
  "children",
  "class",
  "colors",
  "formatPressure",
  "formatVolume",
  "labels",
  "limits",
  "locale",
  "maxMinutes",
  "onKeyDown",
  "onSettingsChange",
  "onSettingsChangeEnd",
  "onStart",
  "onStop",
  "onWaterAnyway",
  "onZonesChange",
  "onZonesChangeEnd",
  "plan",
  "progress",
  "ref",
  "settings",
  "skip",
  "startsAt",
  "style",
  "timeZone",
  "zones",
] as const satisfies readonly (keyof WateringZonesRootProps)[];
