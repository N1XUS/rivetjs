import { floorOf, floorOfRoom, houseRooms, isHouse } from "@rivetjs/cdk/home-plan";
import type { HomeFloor, HomeHouse, HomePlanShape, HomeRoom } from "@rivetjs/cdk/home-plan";
import { signal, untrack } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";
import type { HomePlanView } from "./context.ts";

/** The props that say what is looked at, and how. */
export interface WhereProps {
  /** Rooms, walls, windows, doors, lamps and furniture as plain data, or a house: `{ floors, stairs }`. */
  plan: HomePlanShape | HomeHouse;
  /** Id of the open room, `null` for the whole home. */
  room?: Given<string | null>;
  /** The room that is open at first, when the component holds it. */
  defaultRoom?: string | null;
  /** Called when a room was opened, with `null` when it was left. */
  onRoomChange?: (room: string | null) => void;
  /** Whether the home is flat or stands up. */
  view?: Given<HomePlanView>;
  /** The page shows it flat at first; it stands up when it has come into view. @default "3d" */
  defaultView?: HomePlanView;
  /** Called when the home was laid flat or stands up. */
  onViewChange?: (view: HomePlanView) => void;
  /** Id of the floor of a house. An open room brings its own. @default the lowest one */
  floor?: Given<string>;
  /** The floor that is shown at first, when the component holds it. */
  defaultFloor?: string;
  /** Called when another floor is looked at. */
  onFloorChange?: (floor: string) => void;
  /** Whether all floors of a house are shown, slid apart. */
  isWhole?: Given<boolean>;
  /** Whether the floors are apart at first, when the component holds it. */
  defaultWhole?: boolean;
  /** Called when the floors slide apart or together. */
  onWholeChange?: (isWhole: boolean) => void;
}

/** What is looked at, in one place, with ways to change each of the four. */
export interface Where {
  /** The house, `undefined` for a single plan. */
  house: () => HomeHouse | undefined;
  /** The floors of a house, the lowest first. None for a single plan. */
  floors: () => readonly HomeFloor[];
  /** The floor that is looked at, `undefined` without a house. */
  floor: () => HomeFloor | undefined;
  /** The plan that is shown; of a house the floor that is looked at. */
  plan: () => HomePlanShape;
  /** Id of the open room, `null` for the whole home. */
  room: () => string | null;
  /** The open room itself, when the plan has it. */
  openedRoom: () => HomeRoom | undefined;
  /** Whether the home is flat or stands. */
  view: () => HomePlanView;
  /** Whether all floors are slid apart. */
  isWhole: () => boolean;
  /** Opens another room, or none, and tells the app. */
  setRoom: (room: string | null) => void;
  /** Takes another floor and tells the app. */
  setFloor: (floor: string) => void;
  /** Slides the floors apart or together and tells the app. */
  setWhole: (isWhole: boolean) => void;
  /** Lays the home flat or lets it stand, and tells the app. */
  setView: (view: HomePlanView) => void;
  /** Keeps the floor of the open room, which the app may have opened, so that leaving the room stays on it. */
  keepFloor: () => void;
}

/** Creates the state of what is looked at. The app holds each of the four that it passes, the component the others. */
export function createWhere(props: WhereProps): Where {
  const ownRoom = signal<string | null>(untrack(() => props.defaultRoom ?? null));
  const ownView = signal<HomePlanView>(untrack(() => props.defaultView ?? "3d"));
  const ownFloor = signal<string | null>(untrack(() => props.defaultFloor ?? null));
  const ownWhole = signal(untrack(() => !!props.defaultWhole));

  /** The house, `undefined` for a single plan. */
  const house = (): HomeHouse | undefined => (isHouse(props.plan) ? props.plan : undefined);
  /** The floors of a house, the lowest first. */
  const floors = (): readonly HomeFloor[] => house()?.floors ?? [];
  /** Id of the open room. The app may say `null`, which is not the same as nothing. */
  const room = (): string | null => {
    const given = readGiven(props.room);
    return given === undefined ? ownRoom() : given;
  };
  /** Id of the floor that was chosen last, whatever room is open. */
  const chosenFloor = (): string | null => readGiven(props.floor) ?? ownFloor();
  /** The floor that is looked at. An open room brings its own. */
  const floor = (): HomeFloor | undefined => {
    const all = house();
    const id = room();
    return all && ((id === null ? undefined : floorOfRoom(all, id)) ?? floorOf(all, chosenFloor()));
  };
  /** Whether all floors are slid apart. One floor alone cannot be. */
  const isWhole = (): boolean => floors().length > 1 && !!(readGiven(props.isWhole) ?? ownWhole());
  /** Whether the home is flat or stands. */
  const view = (): HomePlanView => readGiven(props.view) ?? ownView();

  const where: Where = {
    house,
    floors,
    floor,
    plan: () => floor() ?? (props.plan as HomePlanShape),
    room,
    openedRoom: () => houseRooms(props.plan).find(({ id }) => id === room()),
    view,
    isWhole,
    setRoom(next) {
      if (next === untrack(room)) return;
      const given = untrack(() => props.room);
      storeGiven(given, ownRoom, next);
      props.onRoomChange?.(next);
    },
    setFloor(next) {
      // Also while a room is open, which has the last word about the floor: this one stays when the room is left.
      if (next === untrack(() => chosenFloor() ?? floors()[0]?.id)) return;
      const given = untrack(() => props.floor) as Given<string | null> | undefined;
      storeGiven(given, ownFloor, next);
      props.onFloorChange?.(next);
    },
    setWhole(next) {
      if (next === untrack(isWhole)) return;
      const given = untrack(() => props.isWhole);
      storeGiven(given, ownWhole, next);
      props.onWholeChange?.(next);
    },
    setView(next) {
      if (next === untrack(view)) return;
      const given = untrack(() => props.view);
      storeGiven(given, ownView, next);
      props.onViewChange?.(next);
    },
    keepFloor() {
      const shown = untrack(floor);
      if (shown && untrack(room) !== null && props.floor === undefined) ownFloor.set(shown.id);
    },
  };
  return where;
}
