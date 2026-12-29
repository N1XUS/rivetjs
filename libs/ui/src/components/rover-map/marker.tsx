import { homeBounds, homeMapPoint } from "@rivetjs/cdk/home-plan";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { styleOf } from "../../utils/given-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { HOME_MAP } from "../home-plan/home-map.tsx";
import { useRover } from "./context.ts";

/** What a function in `Marker` gets. */
export interface RoverMapMarkerState {
  /** `false` in the garden while only the home is seen. */
  isShown: () => boolean;
}

/** Props of `RoverMap.Marker`, something of yours on the map. */
export interface RoverMapMarkerProps extends ElementProps<"div"> {
  /** Its middle, in units of the plan. */
  at: readonly [x: number, y: number];
  /** How high above the ground, in units of the plan. @default 0 */
  height?: number;
  /** What stands there: an icon, a picture. */
  children?: PartChildren<RoverMapMarkerState>;
}

/** Something of yours at a place of the plan: a cable, a pet, dirt. It goes with the map. */
export const RoverMapMarker = (props: RoverMapMarkerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["at", "children", "class", "height", "ref", "style"]);
  const { aspect, place, plan } = useRover("RoverMap.Marker");
  /** Its place on the map, as CSS writes it. */
  const spot = () => {
    const [x, y] = homeMapPoint(plan(), place(), aspect(), ...local.at, local.height ?? 0);
    return { left: `${(x * 100).toFixed(2)}%`, top: `${(y * 100).toFixed(2)}%` };
  };
  const state: RoverMapMarkerState = {
    isShown() {
      const [x, y] = local.at;
      const lot = place() === "garden" ? plan().garden?.lot : undefined;
      const [left, top, right, bottom] = lot ?? homeBounds(plan());
      return x >= left && x <= right && y >= top && y <= bottom;
    },
  };
  return (
    <div
      data-slot="rover-map-marker"
      {...rest}
      ref={local.ref}
      class={HOME_MAP.marker + (local.class ? ` ${local.class}` : "")}
      data-at={local.at.join(" ")}
      data-away={state.isShown() ? undefined : ""}
      data-height={local.height}
      data-home-map-marker=""
      style={{ ...styleOf(local.style), ...spot() }}
    >
      {renderChildren(local.children, state)}
    </div>
  );
};
