import type { HomeFloor } from "@rivetjs/cdk/home-plan";
import { untrack } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { HomePlanState } from "./context.ts";

/** One floor and how it is, for a function inside `HomePlan.FloorButton` and `HomePlan.FloorTag`. */
export interface HomePlanFloorState {
  /** The floor itself, `undefined` when the house has none with this id. */
  floor: () => HomeFloor | undefined;
  /** Whether it is the one that is looked at. */
  isCurrent: () => boolean;
  /** How many lamps on it are on. */
  lights: () => number;
  /** How many of its devices did not answer. */
  unanswered: () => number;
  /** "3 lights on", or what `floorText` says. */
  text: () => string | undefined;
  /** Goes there, as a press does. */
  show: () => void;
  /** What we draw when the app draws nothing. */
  defaultChildren: () => Content;
}

/** Creates the state of a floor, given as data or by its id. `drawn` is what the part shows by itself. */
export function createFloorState(
  home: HomePlanState,
  wanted: () => HomeFloor | string,
  drawn: (state: HomePlanFloorState) => Content,
): HomePlanFloorState {
  /** The floor itself, found by its id when that was given. */
  const floor = (): HomeFloor | undefined => {
    const one = wanted();
    return typeof one === "string" ? home.floors().find(({ id }) => id === one) : one;
  };
  const state: HomePlanFloorState = {
    floor,
    isCurrent: () => floor() !== undefined && !home.isWhole() && floor()!.id === home.floor()?.id,
    lights: () => (floor() ? home.lights(floor()!.id) : 0),
    unanswered: () => (floor() ? home.unanswered(floor()!.id) : 0),
    text: () => (floor() ? home.floorTextOf(floor()!.id) : undefined),
    show() {
      const one = untrack(floor);
      if (one) home.showFloor(one.id);
    },
    defaultChildren: () => drawn(state),
  };
  return state;
}

/** What a screen reader hears about a floor: its name and the line below it. */
export const nameOfFloor = ({ floor, text }: HomePlanFloorState): string =>
  [floor()?.name, text()].filter(Boolean).join(", ");
