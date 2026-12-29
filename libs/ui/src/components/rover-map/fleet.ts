import type { HomeMapPlace } from "@rivetjs/cdk/home-plan";
import { computed, signal, untrack } from "@rivetjs/reactivity";

import type { RoverMapState } from "./context.ts";
import { partIdsOf, partsAt } from "./plan-parts.ts";
import type { RoverMapPart } from "./plan-parts.ts";
import type { OwnProps, RoverRobot } from "./root-props.ts";

/** The robots, and the one that is looked at. Everything is tracked. */
export interface Fleet {
  /** The part of it that is open to apps. */
  shown: Pick<RoverMapState, "robots" | "robot" | "order">;
  /** The robot that is looked at. */
  robot: () => RoverRobot | undefined;
  /** Whether that robot works in the home or the garden. */
  place: () => HomeMapPlace;
  /** What that robot does right now. */
  state: () => RoverRobot["state"];
  /** Whether that robot takes rooms now. */
  isFree: () => boolean;
  /** Whether that robot does a room at all. */
  canPick: (part: string) => boolean;
  /** Every place some robot works in. */
  places: () => readonly HomeMapPlace[];
  /** Every room some robot can do. */
  parts: () => readonly RoverMapPart[];
  /** Keeps which robot is looked at, for an app that does not. */
  keep: (robot: string) => void;
}

/** Reads the robots of the app. */
export function createFleet(props: OwnProps): Fleet {
  const own = signal<string | undefined>(untrack(() => props.defaultRobot));
  const robot = computed(() => {
    const id = props.robot ?? own();
    return props.robots.find((one) => one.id === id) ?? props.robots[0];
  });
  /** Same content, same object: robots report all the time, and what hangs on this is not made again for it. */
  const places = computed<readonly HomeMapPlace[]>((before?: readonly HomeMapPlace[]) => {
    const now = [...new Set(props.robots.map((one) => one.place ?? "home"))];
    return before && before.join() === now.join() ? before : now;
  });
  /** What the robot that is looked at does. */
  const state = (): RoverRobot["state"] => robot()?.state ?? "idle";
  /** The rooms or zones of a place that some robot can do. */
  const partsIn = (place: HomeMapPlace): readonly RoverMapPart[] => {
    const robots = props.robots.filter((one) => (one.place ?? "home") === place);
    const ids = new Set(robots.flatMap((one) => partIdsOf(props.plan, one)));
    return partsAt(props.plan, place).filter(({ id }) => ids.has(id));
  };

  const shown: Fleet["shown"] = {
    robots: () => props.robots,
    robot,
    order: () => robot()?.order ?? [],
  };
  return {
    shown,
    robot,
    place: () => robot()?.place ?? "home",
    state,
    isFree: () => state() === "idle" || state() === "done",
    canPick: (id) => partIdsOf(props.plan, robot()).includes(id),
    places,
    parts: () => places().flatMap(partsIn),
    keep: (id) => own.set(id),
  } satisfies Fleet;
}
