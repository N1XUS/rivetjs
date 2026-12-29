import type { HomeMapPlace, HomePlanShape } from "@rivetjs/cdk/home-plan";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { HomeMapColors } from "../home-plan/home-map.tsx";
import type { RoverLabel } from "./labels.ts";
import type { RoverMapPart } from "./plan-parts.ts";
import type { RoverRobot } from "./root-props.ts";

/** What a robot can be asked to do by a button. */
export type RoverAction = "start" | "pause" | "dock";

/** What a function child of a part gets, and `useRoverMap()`. */
export interface RoverMapState {
  /** All robots, as the app gave them. */
  robots: () => readonly RoverRobot[];
  /** The robot that is looked at. */
  robot: () => RoverRobot | undefined;
  /** Looks at another one of them. */
  look: (robot: string) => void;
  /** Rooms or zones it was asked to do, in their order. */
  order: () => readonly string[];
  /** Takes a room into the order or out of it, as a press on it does. A robot that drives takes none. */
  choose: (part: string) => void;
  /** Starts it, or goes on after a pause. Nothing happens when that cannot be done now: no room is chosen, it is on its way back. */
  start: () => void;
  /** Stops it where it is. */
  pause: () => void;
  /** Sends it to its dock. */
  dock: () => void;
  /** What it does now, in words. */
  sentence: () => string;
  /** What was asked and has no answer yet. */
  asked: () => RoverAction | undefined;
  /** The last thing that was asked failed. */
  isUnanswered: () => boolean;
}

/** What the root shares with its parts, more than an app gets. */
export interface RoverMapContextValue {
  /** The robots and what can be done with them, open to apps. */
  map: RoverMapState;
  /** One of our words, or the one of the app. */
  label: RoverLabel;
  /** The home, with its garden when it has one. */
  plan: () => HomePlanShape;
  /** The colors of the app, `undefined` for ours. */
  colors: () => HomeMapColors | undefined;
  /** Where the robot that is looked at works. */
  place: () => HomeMapPlace;
  /** Every place some robot works in. */
  places: () => readonly HomeMapPlace[];
  /** Width of the map divided by its height. */
  aspect: () => number;
  /** What the robot that is looked at does. */
  state: () => RoverRobot["state"];
  /** Whether that robot takes rooms now. */
  isFree: () => boolean;
  /** The robot that is looked at does this room at all. */
  canPick: (part: string) => boolean;
  /** Every room some robot can do. */
  parts: () => readonly RoverMapPart[];
  /** Whether the sentence is bad news. */
  isBad: () => boolean;
}

export const RoverMapContext = createContext<RoverMapContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useRover = (part: string): RoverMapContextValue => {
  const context = useContext(RoverMapContext);
  if (!context) throw new Error(`${part} outside RoverMap`);
  return context;
};

/** The robots and what can be done with them, for a component of yours inside. */
export const useRoverMap = (): RoverMapState => useRover("useRoverMap").map;
