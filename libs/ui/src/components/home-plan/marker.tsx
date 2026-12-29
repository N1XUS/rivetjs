import { roomAt } from "@rivetjs/cdk/home-plan";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useHomeContext } from "./context.ts";
import type { HomePlanState } from "./context.ts";
import { styleOf } from "../../utils/given-style.ts";
import { SLOTS } from "./slots.ts";

/** Whether a marker is seen, for a function inside `HomePlan.Marker`. */
export interface HomePlanMarkerState {
  /** `false` while another room is open, or another floor is shown. */
  isShown: () => boolean;
}

/** Props of `HomePlan.Marker`: a place in the home, and what stands there. */
export interface HomePlanMarkerProps extends ElementProps<"div"> {
  /** Its middle, in units of the plan. */
  at: readonly [x: number, y: number];
  /** How high above the floor in 3D, in units of the plan. @default 0 */
  height?: number;
  /** Id of its floor in a house. @default the lowest one */
  floor?: string;
  /** What stands there, or a function that knows whether it is seen. */
  children?: PartChildren<HomePlanMarkerState>;
}

/** Something of yours at a place of the plan: a robot, a person, a warning. It moves with the home and goes when another room is opened. */
export const HomePlanMarker = (props: HomePlanMarkerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["at", "children", "class", "floor", "height", "ref", "style"]);
  const { home, opened } = useHomeContext("HomePlan.Marker");
  const state: HomePlanMarkerState = {
    isShown() {
      const own = home.floors().find(({ id }) => id === local.floor) ?? home.floors()[0];
      if (own && (home.isWhole() || own !== home.floor())) return false;
      const room = roomAt(own ?? home.plan(), ...local.at)?.id;
      return opened() === null || room === undefined || room === opened();
    },
  };
  return (
    <div
      data-slot="home-plan-marker"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.marker, local.class)}
      data-at={local.at.join(" ")}
      data-away={state.isShown() ? undefined : "true"}
      data-floor={local.floor}
      data-height={local.height}
      data-home-plan-marker=""
      style={{ ...styleOf(local.style), "--left": local.at[0], "--top": local.at[1] }}
    >
      {renderChildren(local.children, state)}
    </div>
  );
};

/** Props of `HomePlan.Overlay`, a layer for controls of yours. */
export interface HomePlanOverlayProps extends ElementProps<"div"> {
  /** Your controls, or a function that gets the state of the home. */
  children?: PartChildren<HomePlanState>;
}

/** A layer over the whole picture for controls of yours. Presses and keys in it are not for the home; where it is empty, the home is. */
export const HomePlanOverlay = (props: HomePlanOverlayProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { home } = useHomeContext("HomePlan.Overlay");
  return (
    <div
      data-slot="home-plan-overlay"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.overlay, local.class)}
      data-home-plan-overlay=""
    >
      {renderChildren(local.children, home)}
    </div>
  );
};
