import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { roverMapVariants } from "../../../styles/src/components/rover-map/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { HOME_MAP, homeMapStyle } from "../home-plan/home-map.tsx";
import { useRover } from "./context.ts";
import { partOf } from "./plan-parts.ts";
import type { RoverMapPart } from "./plan-parts.ts";

const SLOTS = roverMapVariants();

/** Props of `RoverMap.Rooms`, all rooms at once. */
export interface RoverMapRoomsProps {
  /** One room: usually a `Room`. @default Room */
  children?: (part: () => RoverMapPart) => Content;
}

/** Every room some robot can do, and every zone of the garden. */
export const RoverMapRooms = (props: RoverMapRoomsProps): JSX.Element => {
  const { parts } = useRover("RoverMap.Rooms");
  return (
    <For each={parts()} by={(part) => part.id}>
      {(part) => (props.children ? props.children(part) : <RoverMapRoom part={part()} />)}
    </For>
  );
};

/** What a function in `Room` gets to draw one room. */
export interface RoverMapRoomState {
  /** The room or the zone, as it is in the plan. */
  part: () => RoverMapPart | undefined;
  /** Its place in the order, from 1. `undefined`: not chosen. */
  number: () => number | undefined;
  /** Whether the robot was asked to do it. */
  isChosen: () => boolean;
  /** The robot takes rooms now. */
  isFree: () => boolean;
  /** Does what a press on it does. */
  toggle: () => void;
  /** A `RoomTag`, as we draw it. */
  defaultChildren: () => Content;
}

const RoomContext = createContext<RoverMapRoomState | null>(null);

/** Gives a piece the room it stands on, and names the piece when there is none. */
const useRoom = (part: string): RoverMapRoomState => {
  const room = useContext(RoomContext);
  if (!room) throw new Error(`${part} outside RoverMap.Room`);
  return room;
};

/** Props of `RoverMap.Room`, the button of one room. */
export interface RoverMapRoomProps extends ElementProps<"button"> {
  /** A room or a zone of the plan, or its id. */
  part: RoverMapPart | string;
  /** It is a button, so no buttons, links or fields in it. @default RoomTag */
  children?: PartChildren<RoverMapRoomState>;
}

/** The button of a room, in its middle. The ground around it does the same. */
export const RoverMapRoom = (props: RoverMapRoomProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "part", "ref", "style"]);
  const { aspect, canPick, isFree, label, map, plan } = useRover("RoverMap.Room");
  /** The room or the zone, also when the app gave only its id. */
  const part = (): RoverMapPart | undefined => {
    const wanted = local.part;
    return typeof wanted === "string" ? partOf(plan(), wanted) : wanted;
  };
  /** Its id, empty when the plan has no such room. */
  const id = (): string => part()?.id ?? "";
  /** Its place in the order, from 1. */
  const number = (): number | undefined => (canPick(id()) ? map.order().indexOf(id()) + 1 : 0) || undefined;
  const state: RoverMapRoomState = {
    part,
    number,
    isChosen: () => number() !== undefined,
    isFree,
    toggle: () => map.choose(untrack(id)),
    defaultChildren: () => <RoverMapRoomTag />,
  };
  /** Where its middle is on the map. */
  const spot = (): Record<string, string> => {
    const one = part();
    if (!one) return {};
    const isRoom = plan().rooms.some((room) => room.id === one.id);
    return homeMapStyle(plan(), isRoom ? "home" : "garden", aspect(), one.box);
  };
  return (
    <button
      type="button"
      aria-label={number() ? label("nth")(part()?.name ?? "", number()!) : part()?.name}
      data-slot="rover-map-room"
      {...rest}
      ref={local.ref}
      aria-disabled={isFree() ? undefined : "true"}
      aria-pressed={state.isChosen()}
      class={HOME_MAP.part + (local.class ? ` ${local.class}` : "")}
      data-away={canPick(id()) ? undefined : ""}
      data-home-map-part={id()}
      style={{ ...styleOf(local.style), ...spot() }}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.toggle();
      }}
    >
      <Provider token={RoomContext} value={state}>
        {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
      </Provider>
    </button>
  );
};

/** Props of `RoverMap.RoomTag`. Its children are for the eye: a screen reader gets the name of the button. */
export type RoverMapRoomTagProps = PartProps<"span">;

/** The name on a room. It has the accent color once the room is chosen, and shakes when the robot takes no rooms. */
export const RoverMapRoomTag = (props: RoverMapRoomTagProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { part } = useRoom("RoverMap.RoomTag");
  return (
    <span
      {...rest}
      ref={local.ref}
      class={`${HOME_MAP.partName} ${composeSlotClassName(SLOTS.name, local.class)}`}
      data-rover-tag=""
    >
      {local.children ?? (
        <>
          {part()?.name}
          <RoverMapRoomNumber />
        </>
      )}
    </span>
  );
};

/** Props of `RoverMap.RoomNumber`. Without children it is the place of the room in the order. */
export type RoverMapRoomNumberProps = PartProps<"span">;

/** It grows out of the name when the room is chosen. */
export const RoverMapRoomNumber = (props: RoverMapRoomNumberProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { number } = useRoom("RoverMap.RoomNumber");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.number, local.class)}>
      <span>{local.children ?? number() ?? "\u00a0"}</span>
    </span>
  );
};
