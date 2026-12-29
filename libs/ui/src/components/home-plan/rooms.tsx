import { floorOfRoom, homeDevices, isHouse } from "@rivetjs/cdk/home-plan";
import type { HomeDevice, HomeFloor, HomeRoom } from "@rivetjs/cdk/home-plan";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useHomeContext } from "./context.ts";
import { styleOf } from "../../utils/given-style.ts";
import { SLOTS } from "./slots.ts";

/** One room and how it is, for a function inside `HomePlan.RoomTag`. */
export interface HomePlanRoomState {
  /** The room itself, `undefined` when the plan has none with this id. */
  room: () => HomeRoom | undefined;
  /** Whether this room fills the view. */
  isOpen: () => boolean;
  /** Whether another room fills the view. */
  isAway: () => boolean;
  /** What `roomText` says about the room. */
  text: () => string | undefined;
  /** The lamps, blinds and doors in it. */
  devices: () => readonly HomeDevice[];
  /** Goes into the room, as a press does. */
  open: () => void;
  /** Its name and its text, as we draw them. */
  defaultChildren: () => Content;
}

/** Creates the state of a room, given as data or by its id. */
const createRoomState = (part: string, given: () => HomeRoom | string): HomePlanRoomState => {
  const { home, opened, rooms, roomText, whole } = useHomeContext(part);
  /** The room itself, found by its id when that was given. */
  const room = (): HomeRoom | undefined => {
    const wanted = given();
    return typeof wanted === "string" ? rooms().find(({ id }) => id === wanted) : wanted;
  };
  /** What the app writes under its name. */
  const text = (): string | undefined => {
    const one = room();
    return one && roomText(one);
  };
  const state: HomePlanRoomState = {
    room,
    isOpen: () => opened() !== null && opened() === room()?.id,
    isAway: () => opened() !== null && opened() !== room()?.id,
    text,
    devices() {
      const id = room()?.id;
      if (id === undefined) return [];
      const all = whole();
      const own = isHouse(all) ? floorOfRoom(all, id) : home.plan();
      return own ? homeDevices(own).filter((device) => device.room === id) : [];
    },
    open: () => home.openRoom(untrack(room)?.id ?? null),
    defaultChildren: () => (
      <>
        {room()?.name}
        <span class={SLOTS.text()} data-slot="home-plan-text">
          {text()}
        </span>
      </>
    ),
  };
  return state;
};

/** Props of `HomePlan.Rooms`, which repeats something for each room. */
export interface HomePlanRoomsProps {
  /** What belongs to one room. @default a Room and a RoomTag for each */
  children?: (room: () => HomeRoom) => Content;
}

/** All rooms of the plan, or of all floors of a house. */
export const HomePlanRooms = (props: HomePlanRoomsProps): JSX.Element => {
  const { rooms } = useHomeContext("HomePlan.Rooms");
  const own = untrack(() => props.children);
  if (own)
    return (
      <For each={rooms()} by={(room) => room.id}>
        {(room) => own(room)}
      </For>
    );
  return (
    <>
      <For each={rooms()} by={(room) => room.id}>
        {(room) => <HomePlanRoom room={room()} />}
      </For>
      <For each={rooms()} by={(room) => room.id}>
        {(room) => <HomePlanRoomTag room={room()} />}
      </For>
    </>
  );
};

/**
 * Props of `HomePlan.Room`. No children: the button is cut to the shape of its room and lies over the whole picture. What is seen of a room
 * is its `RoomTag`.
 */
export interface HomePlanRoomProps extends ElementProps<"button"> {
  /** A room of the plan, or its id. */
  room: HomeRoom | string;
}

/** Makes a room a button that opens it. */
export const HomePlanRoom = (props: HomePlanRoomProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "onClick", "ref", "room", "style"]);
  const { home, opened, whole } = useHomeContext("HomePlan.Room");
  const state = createRoomState("HomePlan.Room", () => local.room);
  /** The walls around the room, which cut the button. */
  const box = (): readonly number[] => state.room()?.box ?? [0, 0, 0, 0];
  /** The floor of the room. In a house a room is pressed only on the floor that is looked at. */
  const floor = (): HomeFloor | undefined => {
    const all = whole();
    return isHouse(all) ? floorOfRoom(all, state.room()?.id ?? "") : undefined;
  };
  return (
    <button
      type="button"
      aria-label={[state.room()?.name, state.text(), floor()?.name].filter(Boolean).join(", ")}
      data-slot="home-plan-room"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.room, local.class)}
      data-home-plan-room={state.room()?.id}
      hidden={opened() !== null || home.isWhole() || floor()?.id !== home.floor()?.id}
      style={{
        ...styleOf(local.style),
        "--left": box()[0],
        "--top": box()[1],
        "--right": box()[2],
        "--bottom": box()[3],
      }}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.open();
      }}
    />
  );
};

/** Props of `HomePlan.RoomTag`, the name on a room. */
export interface HomePlanRoomTagProps extends ElementProps<"div"> {
  /** A room of the plan, or its id. */
  room: HomeRoom | string;
  /** For the eye: a screen reader gets the name of the button. @default the name, and `roomText` below it */
  children?: PartChildren<HomePlanRoomState>;
}

/** The name on a room. It goes to the middle of the room when the home stands up. */
export const HomePlanRoomTag = (props: HomePlanRoomTagProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "room", "style"]);
  const { home } = useHomeContext("HomePlan.RoomTag");
  const state = createRoomState("HomePlan.RoomTag", () => local.room);
  /** Whether a house hides the name: all floors are shown, another one is, or the title says which room is open. */
  const isGone = (): boolean => {
    if (!home.floor()) return false;
    const isOnFloor = home.plan().rooms.some(({ id }) => id === state.room()?.id);
    return home.isWhole() || home.room() !== undefined || !isOnFloor;
  };
  /** Where the name begins on the flat plan. */
  const at = (): readonly number[] => {
    const room = state.room();
    return room?.labelAt ?? [(room?.box[0] ?? 0) + 12, (room?.box[1] ?? 0) + 10];
  };
  return (
    <div
      aria-hidden="true"
      data-slot="home-plan-tag"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.tag, local.class)}
      data-away={state.isAway() || isGone() ? "true" : undefined}
      data-home-plan-tag={state.room()?.id}
      style={{ ...styleOf(local.style), "--left": at()[0], "--top": at()[1] }}
    >
      {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
    </div>
  );
};
