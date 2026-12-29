import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import type {
  WateringLanes,
  WateringPlan,
  WateringProgress,
  WateringSettings,
  WateringZone,
} from "@rivetjs/cdk/watering";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content, Ref } from "@rivetjs/runtime/jsx-runtime";

import type { HomeMapColors } from "../home-plan/home-map.tsx";
import type { Evening } from "./evening.ts";
import type { FirstPicture, FirstPump } from "./first-picture.ts";
import type { Formats } from "./formats.ts";
import type { Words } from "./labels.ts";
import type { Limit, LimitName } from "./limits.ts";
import type { SettingsView } from "./settings-view.ts";

/** The evening, and what can be done about it. */
export interface WateringZonesState {
  /** All zones, in the order they get water. */
  zones: () => readonly WateringZone[];
  /** Season, pauses and the pump of tonight. */
  settings: () => WateringSettings;
  /** What will happen, with what has happened. */
  plan: () => WateringPlan;
  /** What the controller reports, `"planned"` before it began, `"skipped"` when nothing is watered tonight. */
  state: () => WateringProgress["state"] | "planned" | "skipped";
  /** Whether it has begun and is not over yet. */
  isRunning: () => boolean;
  /** Minutes cannot be changed: water runs, or the evening is skipped. */
  isLocked: () => boolean;
  /** What `Sentence` says now, as plain text. */
  sentence: () => string;
  /** What the controller was asked and has not answered yet. */
  asked: () => "start" | "stop" | undefined;
  /** Whether the controller did not answer the last time. */
  isUnanswered: () => boolean;
  /** Start, or go on after a stop. */
  start: () => void;
  /** Stops the water, by calling `onStop`. */
  stop: () => void;
  /** Waters an evening that is skipped, by calling `onWaterAnyway`. */
  waterAnyway: () => void;
  /** Whether the settings are open now. */
  isOpen: () => boolean;
  /** The zone whose settings are open. */
  openZone: () => WateringZone | undefined;
  /** Opens the settings of a zone by its id, or those of all. */
  open: (zone?: string) => void;
  /** Closes the settings, so that the map is there again. */
  close: () => void;
  /** Changes a zone. `isDone`: it is not under a finger any more. @default true */
  change: (zone: string, to: Partial<WateringZone>, isDone?: boolean) => void;
  /** Changes season, pauses or the pump. */
  adjust: (to: Partial<WateringSettings>, isDone?: boolean) => void;
  /** Writes minutes the way the component does. */
  formatMinutes: (minutes: number) => string;
  /** Writes an amount of water the way the component does. */
  formatVolume: (litres: number) => string;
  /** Writes a pressure the way the component does. */
  formatPressure: (bar: number) => string;
  /** Writes the time of day of a minute since the start. */
  formatTime: (minute: number) => string;
  /** Stage, Sentence, Timeline and Actions, as without a function. */
  defaultChildren: () => Content;
}

/** What the root shares with its parts, more than an app gets. */
export interface WateringZonesContextValue {
  /** The evening and what can be done about it, open to apps. */
  watering: WateringZonesState;
  /** Begins the ids that pieces of the picture point at. */
  id: string;
  /** Words of the app, or ours. */
  words: Words;
  /** How times and numbers are written. */
  formats: Formats;
  /** The plan and what has happened. */
  evening: Evening;
  /** Which settings are open, with those that are just closing. */
  settingsView: SettingsView;
  /** The zone whose settings are written, if they are those of a zone. */
  pageZone: () => WateringZone | undefined;
  /** The home with its garden, if there is a map. */
  home: () => HomePlanShape | undefined;
  /** Colors of the app for the map. */
  colors: () => HomeMapColors | undefined;
  /** Id of the zone under a finger, or of the one whose settings are open. */
  chosen: () => string | undefined;
  /** The line of the pump that is moved. */
  line: () => "stopAt" | "goAt" | undefined;
  /** The most minutes a zone may get. */
  most: () => number;
  /** How far a stepper of the settings goes. */
  limit: (name: LimitName) => Limit;
  /** Whether the sentence tells of something that went wrong. */
  isBad: () => boolean;
  /** Whether a press on the start button would do anything. */
  canGo: () => boolean;
  /** Does what the start button says: start, stop, go on, water anyway. */
  go: () => void;
  /** What the start button says now. */
  goText: () => string;
  /** How far apart the times under the axis are, and how much room one needs, for the stylesheet. */
  timeRoom: () => Record<string, number>;
  /** The zones by their ids: another list only when one comes, goes or moves. */
  ids: () => readonly string[];
  /** Follows one zone by its id. A lane that goes keeps its zone until it is gone. */
  followZone: (id: string) => () => WateringZone;
  /** What the page shows before any code runs. */
  first: FirstPicture;
  /** The line of pressure as it is shown first, if there is a pump. */
  firstPump: () => FirstPump | undefined;
  /** Tells the axis that a piece of it has come. */
  joinAxis: () => void;
  /** The behaviour of the axis, attached when somebody touches it first. */
  lanes: () => WateringLanes | undefined;
  /** Tells the root which element is the time axis. */
  axisRef: Ref<HTMLDivElement>;
  /** Tells the root which element is the map. */
  mapRef: Ref<HTMLDivElement>;
  /** Tells the root which element holds the settings. */
  settingsRef: Ref<HTMLDivElement>;
}

export const WateringZonesContext = createContext<WateringZonesContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useWatering = (part: string): WateringZonesContextValue => {
  const context = useContext(WateringZonesContext);
  if (!context) throw new Error(`${part} outside WateringZones`);
  return context;
};

/** The evening and what can be done about it, for a component of yours in it. */
export const useWateringZones = (): WateringZonesState => useWatering("useWateringZones").watering;

/** A zone, and what can be done with it. */
export interface WateringZonesZoneState {
  /** The zone itself, as the app gave it. */
  zone: () => WateringZone;
  /** Minutes it gets tonight, with the season. */
  minutes: () => number;
  /** Those minutes in words, such as "12 min" or "Off". */
  text: () => string;
  /** Whether it gets water right now. */
  isRunning: () => boolean;
  /** It is under a finger, or its settings are open. */
  isChosen: () => boolean;
  /** Whether its minutes cannot be changed now. */
  isLocked: () => boolean;
  /** Opens the settings of this zone. */
  open: () => void;
  /** Sets its minutes, before the season makes them longer or shorter. */
  setMinutes: (minutes: number) => void;
  /** In a Zone: name, lane and value. In a ZoneName or ZoneValue: ours. */
  defaultChildren: () => Content;
}

export const ZoneContext = createContext<WateringZonesZoneState | null>(null);

/** Gives a part the zone around it, and names the part when there is none. */
export const useZone = (part: string): WateringZonesZoneState => {
  const zone = useContext(ZoneContext);
  if (!zone) throw new Error(`${part} outside WateringZones.Zone`);
  return zone;
};

/** The zone around a component of yours. */
export const useWateringZone = (): WateringZonesZoneState => useZone("useWateringZone");
