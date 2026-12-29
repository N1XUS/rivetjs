import type {
  HomeDevice,
  HomeFloor,
  HomeHouse,
  HomePlanShape,
  HomePlanStates,
  HomeRoom,
} from "@rivetjs/cdk/home-plan";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Ref } from "@rivetjs/runtime/jsx-runtime";

import type { HomePlanLabels } from "./labels.ts";
import type { HomePlanLayer } from "./layer-types.ts";

/** How the home is seen: from above, or standing up. */
export type HomePlanView = "flat" | "3d";

/** What a component of yours inside `HomePlan` can read and do. */
export interface HomePlanState {
  /** The plan that is shown; of a house the floor that is looked at. */
  plan: () => HomePlanShape;
  /** The open room, `undefined` for the whole home. */
  room: () => HomeRoom | undefined;
  /** Goes into a room, or with `null` back to the whole home. */
  openRoom: (id: string | null) => void;
  /** Whether the home is flat or stands. */
  view: () => HomePlanView;
  /** Lays the home flat or lets it stand up. */
  setView: (view: HomePlanView) => void;
  /** Turns the standing home. Nothing happens before it has been seen. */
  turnBy: (degrees: number) => void;
  /** What is known of every device, by its id. */
  states: () => HomePlanStates;
  /** How a device is, in words: "80%", "Closed", "No answer". */
  textOf: (device: HomeDevice) => string;
  /** The floors of a house, the lowest first. None for a single plan. */
  floors: () => readonly HomeFloor[];
  /** The floor that is looked at, `undefined` without a house. */
  floor: () => HomeFloor | undefined;
  /** Goes to a floor. An open room is left. */
  showFloor: (id: string) => void;
  /** Whether all floors are slid apart. */
  isWhole: () => boolean;
  /** Slides all floors apart, or together again. */
  showWhole: (isWhole: boolean) => void;
  /** Lamps that are on, of one floor or of the whole home. */
  lights: (floor?: string) => number;
  /** Devices that did not answer, of one floor or of all. */
  unanswered: (floor?: string) => number;
  /** What stands under the name of a floor, or of the whole home: "3 lights on". */
  floorTextOf: (floor?: string) => string | undefined;
  /** How close it is, 1 for the whole picture. */
  zoom: () => number;
  /** Goes closer with a factor above 1, farther with one below. */
  zoomBy: (factor: number) => void;
  /** Goes back to the whole picture. */
  resetZoom: () => void;
  /** Draws your layers again. Only for values that are not signals. */
  redraw: () => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface HomePlanContextValue {
  /** The home and what can be done with it, open to apps. */
  home: HomePlanState;
  /** All words, those of the app in place of ours. */
  labels: () => HomePlanLabels;
  /** Every room of every floor, in the order of the plan. */
  rooms: () => readonly HomeRoom[];
  /** The plan or the house as it was given. */
  whole: () => HomePlanShape | HomeHouse;
  /** All drawings of the app, shown or not. */
  layers: () => readonly HomePlanLayer[];
  /** Whether a layer is shown that wants the devices gone. */
  isAlone: () => boolean;
  /** Writes a zoom, such as "2.6×". */
  formatZoom: (scale: number) => string;
  /** Id of the open room, `null` for the whole home. */
  opened: () => string | null;
  /** What the app writes under the name of a room. */
  roomText: (room: HomeRoom) => string | undefined;
  /** Tells the app that a device was pressed. */
  press: (device: HomeDevice) => void;
  /** What a screen reader hears when somebody has gone somewhere. */
  announcement: () => string | undefined;
  /** The bar at the top, when there is one. */
  bar: Ref<HTMLElement>;
  /** Focuses the home, for a button that goes and has no other to follow it. */
  focusHome: () => void;
}

export const HomePlanContext = createContext<HomePlanContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useHomeContext = (part: string): HomePlanContextValue => {
  const context = useContext(HomePlanContext);
  if (!context) throw new Error(`${part} outside HomePlan`);
  return context;
};

/** The home and what can be done with it, for a component of yours inside `HomePlan`. */
export const useHomePlan = (): HomePlanState => useHomeContext("useHomePlan").home;
