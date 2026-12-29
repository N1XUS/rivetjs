import { moveFocus } from "@rivetjs/cdk/gestures";
import type { HomeFloor } from "@rivetjs/cdk/home-plan";
import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Layers } from "lucide";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useHomeContext } from "./context.ts";
import type { HomePlanState } from "./context.ts";
import { createFloorState, nameOfFloor } from "./floor-state.ts";
import type { HomePlanFloorState } from "./floor-state.ts";
import { styleOf } from "../../utils/given-style.ts";
import { SLOTS } from "./slots.ts";

/** Props of `HomePlan.FloorRail`, the buttons at the side of a house. */
export interface HomePlanFloorRailProps extends ElementProps<"div"> {
  /** What stands in the rail. @default FloorPicker and WholeButton */
  children?: PartChildren<HomePlanState>;
}

/** The buttons at the side of a house. */
export const HomePlanFloorRail = (props: HomePlanFloorRailProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { home } = useHomeContext("HomePlan.FloorRail");
  return (
    <div
      data-slot="home-plan-rail"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.rail, local.class)}
      data-home-plan-controls=""
    >
      {local.children === undefined ? (
        <>
          <HomePlanFloorPicker />
          <HomePlanWholeButton />
        </>
      ) : (
        renderChildren(local.children, home)
      )}
    </div>
  );
};

/** Props of `HomePlan.FloorPicker`, one button for each floor. */
export interface HomePlanFloorPickerProps extends ElementProps<"div"> {
  /** What stands for one floor, the highest first. @default a FloorButton for each */
  children?: (floor: () => HomeFloor) => Content;
}

/** One button for each floor. Pulled up or down, the house follows the finger. */
export const HomePlanFloorPicker = (props: HomePlanFloorPickerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { home, labels } = useHomeContext("HomePlan.FloorPicker");
  const own = untrack(() => local.children);
  /** The place of the floor that is looked at, counted from the lowest one. */
  const level = (): number => {
    const current = home.floor()?.id;
    return Math.max(
      0,
      home.floors().findIndex(({ id }) => id === current),
    );
  };
  return (
    <div
      role="radiogroup"
      aria-label={labels().floor}
      data-slot="home-plan-floors"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.picker, local.class)}
      data-home-plan-controls=""
      data-home-plan-rail=""
      data-rk="ArrowUp ArrowDown ArrowLeft ArrowRight Home End PageUp PageDown"
      data-whole={home.isWhole() ? "" : undefined}
      style={{
        ...styleOf(local.style),
        "--count": home.floors().length,
        "--level": level(),
        "--whole": home.isWhole() ? 1 : 0,
      }}
    >
      <span aria-hidden="true" class={SLOTS.mark()} data-slot="home-plan-mark" />
      <For each={[...home.floors()].reverse()} by={(floor) => floor.id}>
        {(floor) => (own ? own(floor) : <HomePlanFloorButton floor={floor()} />)}
      </For>
    </div>
  );
};

/** Props of `HomePlan.FloorButton`, which goes to one floor. */
export interface HomePlanFloorButtonProps extends ElementProps<"button"> {
  /** A floor of the house, or its id. */
  floor: HomeFloor | string;
  /** Whether it has the dot. @default when a light on this floor is on. A device that did not answer gives a red one. */
  isLit?: boolean;
  /** What stands in the button. @default one or two letters and the dot */
  children?: PartChildren<HomePlanFloorState>;
}

/** Goes to a floor. The arrow keys go to the floors beside it. */
export const HomePlanFloorButton = (props: HomePlanFloorButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "floor",
    "isLit",
    "onClick",
    "onKeyDown",
    "ref",
  ]);
  const { home } = useHomeContext("HomePlan.FloorButton");
  /** Which dot it has: a light is on, or a device did not answer. */
  const lit = (): string | undefined => {
    if (local.isLit !== undefined) return local.isLit ? "on" : undefined;
    if (state.unanswered()) return "lost";
    return state.lights() ? "on" : undefined;
  };
  const state = createFloorState(
    home,
    () => local.floor,
    ({ floor }) => (
      <>
        {floor()?.short ?? floor()?.name.slice(0, 1)}
        <span aria-hidden="true" class={SLOTS.dot()} data-lit={lit()} data-slot="home-plan-dot" />
      </>
    ),
  );
  return (
    <button
      type="button"
      role="radio"
      aria-checked={state.isCurrent()}
      aria-label={nameOfFloor(state)}
      data-slot="home-plan-floor-button"
      tabIndex={state.floor()?.id === home.floor()?.id ? 0 : -1}
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.pick, local.class)}
      data-home-plan-pick={state.floor()?.id}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.show();
      }}
      onKeyDown={(event) => {
        if (!appFirst(local.onKeyDown, event) || event.metaKey || event.ctrlKey || event.altKey) return;
        const next = floorByKey(event, untrack(home.floors), untrack(state.floor)?.id);
        if (!next) return;
        event.preventDefault();
        event.stopPropagation();
        const rail = event.currentTarget.closest("[data-home-plan-rail]");
        home.showFloor(next.id);
        const button = `[data-home-plan-pick="${CSS.escape(next.id)}"]`;
        queueMicrotask(() => moveFocus(rail?.querySelector<HTMLElement>(button)));
      }}
    >
      {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
    </button>
  );
};

/** A key that was pressed on the button of a floor. */
interface FloorKey {
  /** The name of the key, such as "ArrowUp". */
  readonly key: string;
  /** The button, which knows in which direction the page is written. */
  readonly currentTarget: Element;
}

/** The floor a key goes to from another one, `undefined` for any other key. */
function floorByKey(
  { key, currentTarget }: FloorKey,
  floors: readonly HomeFloor[],
  current: string | undefined,
): HomeFloor | undefined {
  const from = floors.findIndex(({ id }) => id === current);
  const last = floors.length - 1;
  const forward = getComputedStyle(currentTarget).direction === "rtl" ? -1 : 1;
  const places: Record<string, number> = {
    ArrowUp: from + 1,
    ArrowDown: from - 1,
    ArrowRight: from + forward,
    ArrowLeft: from - forward,
    Home: 0,
    End: last,
  };
  const to = places[key];
  return to === undefined ? undefined : floors[Math.min(last, Math.max(0, to))];
}

/** Props of `HomePlan.WholeButton`, which shows all floors at once. */
export interface HomePlanWholeButtonProps extends ElementProps<"button"> {
  /** What stands in the button. @default an icon with layers */
  children?: PartChildren<HomePlanState>;
}

/** Slides all floors apart, and together again. */
export const HomePlanWholeButton = (props: HomePlanWholeButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const { home, labels } = useHomeContext("HomePlan.WholeButton");
  return (
    <button
      type="button"
      aria-label={labels().whole}
      data-slot="home-plan-whole"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.whole, local.class)}
      aria-pressed={home.isWhole()}
      data-home-plan-whole=""
      onClick={(event) => {
        if (appFirst(local.onClick, event)) home.showWhole(!untrack(home.isWhole));
      }}
    >
      {local.children === undefined ? (
        <Icon icon={Layers} aria-hidden="true" />
      ) : (
        renderChildren(local.children, home)
      )}
    </button>
  );
};
