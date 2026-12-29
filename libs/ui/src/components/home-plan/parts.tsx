import { computed } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { HomePlanBackButton, HomePlanControls } from "./controls.tsx";
import { useHomeContext } from "./context.ts";
import { HomePlanDevices } from "./devices.tsx";
import { HomePlanFloorRail } from "./floor-rail.tsx";
import { HomePlanFloors } from "./floors.tsx";
import { HomePlanLayers } from "./layers.tsx";
import { HomePlanRooms } from "./rooms.tsx";
import { SLOTS } from "./slots.ts";
import { HomePlanStairs } from "./stairs.tsx";
import { HomePlanTitle } from "./title.tsx";
import { HomePlanZoomControls } from "./zoom-controls.tsx";

/** What a home has besides its rooms. It decides which parts there are. */
interface HomePlanPartsProps {
  /** Whether it is a house with floors, even with a single one. */
  isHouse: boolean;
  /** Whether the app has drawings in it. */
  hasLayers: boolean;
  /** Whether it can be brought closer. */
  isZoomable: boolean;
  /** Whether a press on a device does something. */
  hasDevices: boolean;
  /** Whether the bar at the top is wanted. */
  hasControls: boolean;
}

/** All parts of a home whose app wrote none of its own. */
export const HomePlanParts = (props: HomePlanPartsProps): JSX.Element => {
  const { home } = useHomeContext("HomePlan");
  // One word for each group of parts, so that another plan of the same kind keeps all of them.
  const kind = computed(() =>
    [
      home.floors().length > 1 && "floors",
      props.isHouse && "title",
      props.hasLayers && "layers",
      props.isZoomable && "zoom",
    ]
      .filter(Boolean)
      .join(" "),
  );
  /** The parts this kind of home has, from the lowest to the highest. */
  const parts = (): Content => {
    const all = kind();
    const hasFloors = all.includes("floors");
    return (
      <>
        {hasFloors ? <HomePlanFloors /> : null}
        <HomePlanRooms />
        {hasFloors ? <HomePlanStairs /> : null}
        {all.includes("layers") ? <HomePlanLayers /> : null}
        {props.hasDevices ? <HomePlanDevices /> : null}
        {all.includes("title") ? <HomePlanTitle /> : null}
        <HomePlanBackButton />
        <HomePlanLive />
        {props.hasControls ? <HomePlanControls /> : null}
        {hasFloors ? <HomePlanFloorRail /> : null}
        {all.includes("zoom") ? <HomePlanZoomControls /> : null}
      </>
    );
  };
  return <>{parts()}</>;
};

/** Tells screen readers where somebody has gone. */
export const HomePlanLive = (): JSX.Element => {
  const { announcement } = useHomeContext("HomePlan");
  return (
    <span role="status" class={SLOTS.live()}>
      {announcement()}
    </span>
  );
};
