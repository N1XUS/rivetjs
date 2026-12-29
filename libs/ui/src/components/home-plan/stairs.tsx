import { isHouse } from "@rivetjs/cdk/home-plan";
import type { HomeFloor } from "@rivetjs/cdk/home-plan";
import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowDown, ArrowUp } from "lucide";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useHomeContext } from "./context.ts";
import { styleOf } from "../../utils/given-style.ts";
import { SLOTS } from "./slots.ts";

/** Props of `HomePlan.Stairs`, which repeats something for both ends of all stairs. */
export interface HomePlanStairsProps {
  /** One end of the stairs: the room they are in, and the one they lead to. @default a StairsButton for each */
  children?: (from: string, to: string) => Content;
}

/** The stairs of the open room lead to the room at their other end. */
export const HomePlanStairs = (props: HomePlanStairsProps): JSX.Element => {
  const { whole } = useHomeContext("HomePlan.Stairs");
  const own = untrack(() => props.children);
  /** Both ends of all stairs, each with the room it starts in and the room it leads to. */
  const ends = (): (readonly [string, string])[] => {
    const house = whole();
    if (!isHouse(house)) return [];
    return (house.stairs ?? []).flatMap(({ rooms: [lower, upper] }) => [
      [lower, upper] as const,
      [upper, lower] as const,
    ]);
  };
  return (
    <For each={ends()} by={(end) => JSON.stringify(end)}>
      {(end) => {
        const [from, to] = untrack(end);
        return own ? own(from, to) : <HomePlanStairsButton from={from} to={to} />;
      }}
    </For>
  );
};

/** Where stairs lead, for a function inside `HomePlan.StairsButton`. */
export interface HomePlanStairsButtonState {
  /** The floor they lead to. */
  floor: () => HomeFloor | undefined;
  /** Whether they lead up from here. */
  isUp: () => boolean;
}

/** Props of `HomePlan.StairsButton`, at one end of the stairs. */
export interface HomePlanStairsButtonProps extends ElementProps<"button"> {
  /** Id of the room it is shown in. */
  from: string;
  /** Id of the room at the other end. */
  to: string;
  /** What stands in the button. @default an arrow and the name of the floor */
  children?: PartChildren<HomePlanStairsButtonState>;
}

/** The button on the stairs of the open room. It opens the room at their other end. */
export const HomePlanStairsButton = (props: HomePlanStairsButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "from", "onClick", "ref", "style", "to"]);
  const { home, opened, whole } = useHomeContext("HomePlan.StairsButton");
  /** The place of the floor that has a room, counted from the lowest one. */
  const levelOf = (room: string): number =>
    home.floors().findIndex(({ rooms }) => rooms.some(({ id }) => id === room));
  const state: HomePlanStairsButtonState = {
    floor: () => home.floors()[levelOf(local.to)],
    isUp: () => levelOf(local.to) > levelOf(local.from),
  };
  /** The middle of the stairs on the plan. */
  const at = (): readonly [number, number] => {
    const house = whole();
    if (!isHouse(house)) return [0, 0];
    const stairs = house.stairs?.find(({ rooms }) => rooms.includes(local.from) && rooms.includes(local.to));
    return stairs ? [(stairs.box[0] + stairs.box[2]) / 2, (stairs.box[1] + stairs.box[3]) / 2] : [0, 0];
  };
  return (
    <button
      type="button"
      data-slot="home-plan-stairs"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.stairs, local.class)}
      data-away={opened() === local.from ? undefined : "true"}
      data-home-plan-stairs={`${local.from} ${local.to}`}
      style={{ ...styleOf(local.style), "--left": at()[0], "--top": at()[1] }}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) home.openRoom(local.to);
      }}
    >
      {local.children === undefined ? (
        <>
          {state.isUp() ? (
            <Icon icon={ArrowUp} aria-hidden="true" />
          ) : (
            <Icon icon={ArrowDown} aria-hidden="true" />
          )}
          {state.floor()?.name}
        </>
      ) : (
        renderChildren(local.children, state)
      )}
    </button>
  );
};
