import type { HomePlanStates } from "@rivetjs/cdk/home-plan";

import type { HomePlanState } from "./context.ts";
import type { DeviceWords } from "./device-words.ts";
import type { HomeEngine } from "./engine.ts";
import type { HomeMoves } from "./moves.ts";
import type { Where } from "./where.ts";

/** Everything a home is made of besides its markup. */
interface HomeStateParts {
  /** What is looked at, and how. */
  where: Where;
  /** What people can do with the home. */
  moves: HomeMoves;
  /** Devices in words and numbers. */
  words: DeviceWords;
  /** The canvas, once the home came into view. */
  engine: HomeEngine;
  /** What is known of every device, by its id. */
  states: () => HomePlanStates;
  /** How close the home is, 1 for the whole picture. */
  zoom: () => number;
}

/** Puts together what an app can read and do, in one object. */
export const createHomeState = ({
  where,
  moves,
  words,
  engine,
  states,
  zoom,
}: HomeStateParts): HomePlanState => ({
  plan: where.plan,
  room: where.openedRoom,
  openRoom: moves.goToRoom,
  view: where.view,
  setView: moves.turnInto,
  states,
  floors: where.floors,
  floor: where.floor,
  showFloor: moves.showFloor,
  isWhole: where.isWhole,
  showWhole: moves.showWhole,
  ...words,
  zoom,
  turnBy: engine.turnBy,
  zoomBy: engine.zoomBy,
  resetZoom: engine.resetZoom,
  redraw: engine.redraw,
});
