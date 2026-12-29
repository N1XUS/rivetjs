import { onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { roverMapVariants } from "../../../styles/src/components/rover-map/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { HOME_MAP, HomeMap } from "../home-plan/home-map.tsx";
import type { HomeMapPen } from "../home-plan/home-map.tsx";
import { useRover } from "./context.ts";
import type { RoverMapState } from "./context.ts";
import { groundPicture, robotPicture } from "./first-picture.tsx";
import { createMapBehavior } from "./map-behavior.ts";
import { RoverMapRooms } from "./rooms.tsx";
import type { RoverRobot } from "./root-props.ts";

const SLOTS = roverMapVariants();

/** Props of `RoverMap.Map`, the picture. */
export interface RoverMapMapProps extends ElementProps<"div"> {
  /** What lies over the picture: rooms, and markers of yours. @default Rooms */
  children?: PartChildren<RoverMapState>;
}

/** Home or garden with the robots in it. */
export const RoverMapMap = (props: RoverMapMapProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const context = useRover("RoverMap.Map");
  const { aspect, colors, map: rover, place, places, plan } = context;
  const stage = createRef<HTMLDivElement>();
  const behavior = createMapBehavior(context);
  clientEffect(
    () => {
      const element = stage();
      const robots = rover.robots();
      void place();
      if (element) behavior.show(element, robots);
    },
    { when: "visible" },
  );
  onCleanup(behavior.destroy);

  /** The robots of the first picture. A mower is there only while the garden is seen. */
  const seen = (): RoverRobot[] =>
    rover.robots().filter((robot) => robot.place !== "garden" || place() === "garden");
  /** Under the names of the rooms. */
  const under = (pen: HomeMapPen): Content =>
    untrack(() => seen().map((robot) => groundPicture(robot, pen, plan())));
  /** Over the names and everything else. */
  const over = (pen: HomeMapPen): Content => untrack(() => seen().map((robot) => robotPicture(robot, pen)));
  /** The first picture is made again when a robot comes or goes before the canvas has taken over. */
  const shape = (): string => [place(), ...places(), ...rover.robots().map(({ id }) => id)].join();

  return (
    <div
      data-slot="rover-map-map"
      {...rest}
      ref={(element) => {
        bindRef(element, stage as never);
        bindRef(element, local.ref as never);
      }}
      class={`${HOME_MAP.root} ${composeSlotClassName(SLOTS.map, local.class)}`}
      style={{ ...styleOf(local.style), aspectRatio: aspect() }}
    >
      <HomeMap
        aspect={aspect()}
        colors={untrack(colors)}
        over={over}
        place={place()}
        plan={untrack(plan)}
        redraw={shape}
        under={under}
      >
        {local.children === undefined ? <RoverMapRooms /> : renderChildren(local.children, rover)}
      </HomeMap>
    </div>
  );
};
