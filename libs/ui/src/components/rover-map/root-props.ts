import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import type { RoverState } from "@rivetjs/cdk/rover-map";

import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { HomeMapColors } from "../home-plan/home-map.tsx";
import type { RoverMapState } from "./context.ts";
import type { RoverMapLabels } from "./labels.ts";

/** What a robot did, once it is done. */
interface RoverResult {
  /** Ground it has done, in square meters. */
  area?: number;
  /** How many minutes it took. */
  minutes: number;
}

/** One robot, as the app knows it now. */
export interface RoverRobot extends Omit<RoverState, "isCaught"> {
  /** What people call the robot. */
  name: string;
  /**
   * - `idle`: at its dock, rooms can be chosen. - `run`: it works. - `pause`: somebody stopped it. - `caught`: it cannot go on by itself.
   * - `back`: on its way to the dock. - `done`: everything is done.
   */
  state: "idle" | "run" | "pause" | "caught" | "back" | "done";
  /** Rooms or zones it was asked to do, in their order. */
  order: readonly string[];
  /** What it can do at all. @default all rooms, or all zones but beds */
  parts?: readonly string[];
  /** The room or the zone it is in. */
  part?: string;
  /** Minutes it still needs. Before it starts: minutes it will need. */
  left?: number;
  /** What it did, once it is done. */
  result?: RoverResult;
  /** Why it is caught: "Caught on a cable". */
  problem?: string;
}

/** What an app passes to `RoverMap`: the plan, the robots, and what a press asks them to do. */
export interface RoverMapRootProps extends Omit<ElementProps<"div">, "onPause"> {
  /** Read once. A `garden` in it is for robots with `place: "garden"`. */
  plan: HomePlanShape;
  /** All robots of the home, as they are known now. */
  robots: readonly RoverRobot[];
  /** The robot that is looked at, by its id. Left out, the component keeps it. */
  robot?: string;
  /** The robot that is looked at in the beginning. @default the first one */
  defaultRobot?: string;
  /** Somebody looks at another robot. */
  onRobotChange?: (robot: string) => void;
  /** Rooms were chosen or taken back. */
  onOrderChange?: (robot: string, order: readonly string[]) => void;
  /** Start, or go on after a pause. While a returned promise is open the button is pale; if it fails, the robot did not answer. */
  onStart?: (robot: string) => unknown;
  /** Stop where it is. A returned promise counts as for `onStart`. */
  onPause?: (robot: string) => unknown;
  /** Drive home. A returned promise counts as for `onStart`. */
  onDock?: (robot: string) => unknown;
  /** Your own colors for the map. */
  colors?: HomeMapColors;
  /** Language of the numbers in it. @default the nearest I18nProvider */
  locale?: string;
  /** Words in another language, only those you want to change. */
  labels?: Partial<RoverMapLabels>;
  /** The parts, in your order, with anything of yours between them. @default Robots when there are several, Map, Line and Actions */
  children?: PartChildren<RoverMapState>;
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "children",
  "class",
  "colors",
  "defaultRobot",
  "labels",
  "locale",
  "onDock",
  "onOrderChange",
  "onPause",
  "onRobotChange",
  "onStart",
  "plan",
  "ref",
  "robot",
  "robots",
  "style",
] as const;

/** The props of the root that its helpers read, each one live. */
export type OwnProps = Pick<RoverMapRootProps, (typeof OWN_PROPS)[number]>;
