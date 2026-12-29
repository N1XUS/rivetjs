import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { livePillVariants } from "../../../styles/src/components/live-pill/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";

const SLOTS = livePillVariants();

/** The two scenes a finger can pull a part between. */
export interface LivePillPull {
  /** Name of the scene that counts as `0`. */
  from: string;
  /** Name of the scene that counts as `1`. */
  to: string;
}

/** What an app passes to `LivePill.Part`: its scenes, and whether it can be pulled. */
export interface LivePillPartProps extends Omit<ElementProps<"div">, "onProgress"> {
  /** The `LivePill.Scene`s this shape turns into. Without one for the current scene, the shape goes into its neighbour. */
  children?: Content;
  /** Two scenes a finger can pull between, up and down. Give the same change to a button or to a press on the scene. */
  pull?: LivePillPull;
}

/** One shape of the pill. Two of them split and join like drops. */
export const LivePillPart = (props: LivePillPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "pull"]);
  return (
    <div
      data-slot="live-pill-part"
      {...rest}
      class={composeSlotClassName(SLOTS.part, local.class)}
      data-scene-part=""
      data-scene-pull={local.pull ? `${local.pull.from} ${local.pull.to}` : undefined}
    >
      <div data-scenes-clip="">
        <div data-scenes-clip="">{local.children}</div>
      </div>
    </div>
  );
};
