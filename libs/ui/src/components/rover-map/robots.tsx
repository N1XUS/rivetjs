import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { roverMapVariants } from "../../../styles/src/components/rover-map/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { PartChildren } from "../../utils/part-props.ts";
import { SegmentItem, SegmentRoot } from "../segment/index.ts";
import type { SegmentItemProps, SegmentRootProps } from "../segment/index.ts";
import { useRover } from "./context.ts";
import type { RoverRobot } from "./root-props.ts";

const SLOTS = roverMapVariants();

/** The props of a `Segment` that say which robot is looked at: the map knows that. */
type SelectionProps = "selectedKey" | "defaultSelectedKey" | "onSelectionChange" | "allowsEmptySelection";

/** Props of `RoverMap.Robots`: those of a `Segment`. */
export interface RoverMapRobotsProps extends Omit<SegmentRootProps, "children" | SelectionProps> {
  /** One robot: usually a `Robot`. @default Robot */
  children?: (robot: () => RoverRobot) => Content;
}

/** The switch between robots, a `Segment`. */
export const RoverMapRobots = (props: RoverMapRobotsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { label, map } = useRover("RoverMap.Robots");
  return (
    <SegmentRoot
      aria-label={label("robots")}
      {...rest}
      class={composeSlotClassName(SLOTS.robots, local.class as string | undefined)}
      selectedKey={map.robot()?.id ?? null}
      onSelectionChange={(key) => map.look(String(key))}
    >
      <For each={map.robots()} by={(robot) => robot.id}>
        {(robot) => (local.children ? local.children(robot) : <RoverMapRobot robot={robot()} />)}
      </For>
    </SegmentRoot>
  );
};

/** What a function in `Robot` gets to draw one robot. */
export interface RoverMapRobotState {
  /** The robot, as the app knows it now. */
  robot: () => RoverRobot;
  /** It is the one that is looked at. */
  isShown: () => boolean;
  /** Looks at it, as a press does. */
  look: () => void;
  /** Its name, as we draw it. */
  defaultChildren: () => Content;
}

/** Props of `RoverMap.Robot`: those of an item of a `Segment`. */
export interface RoverMapRobotProps extends Omit<SegmentItemProps, "children" | "id"> {
  /** Which one it is, from the function child of `Robots`. */
  robot: RoverRobot;
  /** What stands on the item. @default its name */
  children?: PartChildren<RoverMapRobotState>;
}

/** One robot in the switch. */
export const RoverMapRobot = (props: RoverMapRobotProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "robot"]);
  const { map } = useRover("RoverMap.Robot");
  const { id } = untrack(() => local.robot);
  const state: RoverMapRobotState = {
    robot: () => local.robot,
    isShown: () => map.robot()?.id === id,
    look: () => map.look(id),
    defaultChildren: () => <>{local.robot.name}</>,
  };
  return (
    <SegmentItem {...rest} id={id}>
      {() => (local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state))}
    </SegmentItem>
  );
};
