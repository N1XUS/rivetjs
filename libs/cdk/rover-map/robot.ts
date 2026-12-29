import { reducesMotion } from "../gestures/utils.ts";
import type { HomeMapPlace } from "../home-plan/map.ts";
import type { Point } from "../home-plan/plan.ts";
import { distancesOf, goesOn, type RoverPoint } from "./track.ts";

/** One robot, as it is known now. A new object is a new report. */
export interface RoverState {
  /** Tells it from the others, also when its name changes. */
  id: string;
  /** Whether it works in the home or in its garden. @default "home" */
  place?: HomeMapPlace;
  /** Where it stands when it has nothing to do, in units of the plan. */
  dock: Point;
  /** Where it is, in units of the plan. @default the dock */
  at?: Point | undefined;
  /** What it has driven, in the order of time. It ends at `at`. */
  track?: readonly RoverPoint[] | undefined;
  /** Rooms or zones it was asked to do. */
  order?: readonly string[] | undefined;
  /** Whether it cannot go on by itself. */
  isCaught?: boolean;
}

/** One robot, as it is drawn now. It glides after its reports. */
export interface DrawnRobot {
  /** The last report that was read. */
  state: RoverState;
  /** The way it glides along. */
  way: readonly RoverPoint[];
  /** Distances of the points of `way` from its start. */
  far: number[];
  /** How much of the way is shown, in units of the plan. */
  shown: number;
  /** How fast that grows, in units per second. */
  speed: number;
  /** Where it is drawn, in units of the plan. */
  at: Point;
  /** Where it looks, in radians. */
  turn: number;
  /** When it was heard of last, in milliseconds. Frames do not count this: at rest there are none. */
  heard: number;
  /** How long it still shakes, in seconds. */
  shake: number;
  /** How much of each chosen room is colored, 0 to 1. */
  picks: Map<string, number>;
}

/** Reports come about this often; a longer pause does not make it slower. In seconds. */
const LONGEST = 1.5;
/** It shakes this long when it gets caught, in seconds. */
export const SHAKE = 0.3;

/** Where a report says it is. */
const placeOf = ({ at, dock }: RoverState): Point => at ?? dock;

/** The track of a report, with the place it is at as the last point. */
const wayOf = (state: RoverState): readonly RoverPoint[] => {
  const { track = [] } = state;
  const [x, y] = placeOf(state);
  const last = track.at(-1);
  return last && last[0] === x && last[1] === y ? track : [...track, [x, y, false]];
};

/** Draws a robot that was not there before: at once where it is, and with its whole track. */
export function firstDrawn(state: RoverState): DrawnRobot {
  const way = wayOf(state);
  const far = distancesOf(way);
  const at = placeOf(state);
  const before = way.at(-2);
  return {
    state,
    way,
    far,
    shown: far.at(-1)!,
    speed: 0,
    at,
    turn: before ? Math.atan2(at[1] - before[1], at[0] - before[0]) : -Math.PI / 2,
    heard: performance.now(),
    shake: 0,
    picks: new Map((state.order ?? []).map((id) => [id, 1])),
  };
}

/** Sends a robot along the way of a new report. */
const setOut = (robot: DrawnRobot, state: RoverState, way: readonly RoverPoint[], now: number): void => {
  const isTracked = !!state.track?.length;
  if (isTracked && goesOn(robot.way, way)) robot.way = way;
  else {
    // Another way, or only a place: straight on from where it is.
    const [x, y] = placeOf(state);
    const [u, v] = robot.at;
    robot.way = isTracked
      ? way
      : [
          [u, v, false],
          [x, y, false],
        ];
    robot.shown = isTracked ? Math.max(0, distancesOf(way).at(-1)! - Math.hypot(x - u, y - v)) : 0;
  }
  robot.far = distancesOf(robot.way);
  // As long as it took until this report, so that it drives evenly.
  const seconds = Math.min(LONGEST, Math.max(0.1, (now - robot.heard) / 1000));
  robot.speed = (robot.far.at(-1)! - robot.shown) / seconds;
  robot.heard = now;
};

/** Reads a report of a robot that is drawn already. */
export function hearReport(robot: DrawnRobot, state: RoverState, now: number): void {
  if (state === robot.state) return;
  if (state.isCaught && !robot.state.isCaught && !reducesMotion()) robot.shake = SHAKE;
  const way = wayOf(state);
  const [x, y] = placeOf(state);
  const [u, v] = placeOf(robot.state);
  if (x !== u || y !== v || way.length !== robot.way.length) setOut(robot, state, way, now);
  robot.state = state;
}
