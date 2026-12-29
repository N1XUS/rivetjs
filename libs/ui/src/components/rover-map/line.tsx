import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { roverMapVariants } from "../../../styles/src/components/rover-map/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { useRover } from "./context.ts";
import type { RoverMapState } from "./context.ts";

const SLOTS = roverMapVariants();

/** Props of `RoverMap.Line` and `RoverMap.Actions`. */
export interface RoverMapPartProps extends ElementProps<"div"> {
  /** What stands in the row. @default the sentence, or both buttons */
  children?: PartChildren<RoverMapState>;
}

/** What the robot does now, in words. A screen reader hears it from the component, also without this part. */
export const RoverMapLine = (props: RoverMapPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { isBad, map } = useRover("RoverMap.Line");
  return (
    <div
      data-slot="rover-map-line"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.line, local.class)}
      data-bad={isBad() ? "true" : undefined}
    >
      {local.children === undefined ? (
        <TextSwapRoot animation="status" dir="auto">
          {map.sentence()}
        </TextSwapRoot>
      ) : (
        renderChildren(local.children, map)
      )}
    </div>
  );
};
