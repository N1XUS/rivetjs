import { houseWhole, isHouse } from "@rivetjs/cdk/home-plan";
import type { HomeFloor } from "@rivetjs/cdk/home-plan";
import { sharedLetters } from "@rivetjs/cdk/text-transition";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";
import { useHomeContext } from "./context.ts";
import { createFloorState, nameOfFloor } from "./floor-state.ts";
import type { HomePlanFloorState } from "./floor-state.ts";
import { styleOf } from "../../utils/given-style.ts";
import { SLOTS } from "./slots.ts";

/** Props of `HomePlan.Floors`, which repeats something for each floor. */
export interface HomePlanFloorsProps {
  /** What belongs to one floor of the whole house. @default a Floor and a FloorTag for each */
  children?: (floor: () => HomeFloor) => Content;
}

/** The floors of the whole house. */
export const HomePlanFloors = (props: HomePlanFloorsProps): JSX.Element => {
  const { home } = useHomeContext("HomePlan.Floors");
  const own = untrack(() => props.children);
  if (own)
    return (
      <For each={home.floors()} by={(floor) => floor.id}>
        {(floor) => own(floor)}
      </For>
    );
  return (
    <>
      <For each={home.floors()} by={(floor) => floor.id}>
        {(floor) => <HomePlanFloor floor={floor()} />}
      </For>
      <For each={home.floors()} by={(floor) => floor.id}>
        {(floor) => <HomePlanFloorTag floor={floor()} />}
      </For>
    </>
  );
};

/** Props of `HomePlan.Floor`. No children: the button is cut to the shape of its floor. What is seen of it is its `FloorTag`. */
export interface HomePlanFloorProps extends ElementProps<"button"> {
  /** A floor of the house, or its id. */
  floor: HomeFloor | string;
}

/** Makes a floor of the whole house a button that goes there. */
export const HomePlanFloor = (props: HomePlanFloorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "floor", "onClick", "ref"]);
  const { home } = useHomeContext("HomePlan.Floor");
  const state = createFloorState(
    home,
    () => local.floor,
    () => null,
  );
  return (
    <button
      type="button"
      aria-label={nameOfFloor(state)}
      data-slot="home-plan-floor"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.area, local.class)}
      data-home-plan-floor={state.floor()?.id}
      hidden={!home.isWhole()}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.show();
      }}
    />
  );
};

/** Props of `HomePlan.FloorTag`, the name on a floor. */
export interface HomePlanFloorTagProps extends ElementProps<"div"> {
  /** A floor of the house, or its id. */
  floor: HomeFloor | string;
  /** For the eye: a screen reader gets the name of the button. @default the name and the line below it, side by side */
  children?: PartChildren<HomePlanFloorState>;
}

/** The name on a floor of the whole house. */
export const HomePlanFloorTag = (props: HomePlanFloorTagProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "floor", "ref", "style"]);
  const { home, whole } = useHomeContext("HomePlan.FloorTag");
  const state = createFloorState(
    home,
    () => local.floor,
    ({ floor, text }) => (
      <>
        <span class={SLOTS.name()}>{floor()?.name}</span>
        <TextSwapRoot animation={sharedLetters} class="home-plan__note">
          {text()}
        </TextSwapRoot>
      </>
    ),
  );
  /** The middle of its front edge in the flat picture of all floors. */
  const at = (): readonly [number, number] => {
    const house = whole();
    const floor = state.floor();
    if (!floor || !isHouse(house)) return [0, 0];
    const boxes = floor.rooms.map(({ box }) => box);
    const left = Math.min(...boxes.map((box) => box[0]));
    const right = Math.max(...boxes.map((box) => box[2]));
    const front = Math.max(...boxes.map((box) => box[3]));
    const level = house.floors.findIndex(({ id }) => id === floor.id);
    return [(left + right) / 2, front - level * houseWhole(house).gap];
  };
  return (
    <div
      aria-hidden="true"
      data-slot="home-plan-floor-tag"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.floorTag, local.class)}
      data-away={home.isWhole() ? undefined : "true"}
      data-home-plan-floor-tag={state.floor()?.id}
      style={{ ...styleOf(local.style), "--left": at()[0], "--top": at()[1] }}
    >
      {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
    </div>
  );
};
