import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { activityGridVariants } from "../../../styles/src/components/activity-grid/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";

const SLOTS = activityGridVariants();

/** What the legend takes besides the attributes of a `div`. */
export interface ActivityGridLegendProps extends PartProps<"div"> {
  /** Stands beside the palest square of the scale. @default "Less" */
  less?: Content;
  /** Stands beside the strongest square of the scale. @default "More" */
  more?: Content;
  /** Stands before the scale, e.g. the total of the year. */
  children?: Content;
}

/** The scale from "less" to "more", for a place below the grid. */
export const ActivityGridLegend = (props: ActivityGridLegendProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "less", "more", "ref"]);
  return (
    <div
      data-slot="activity-grid-legend"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.legend, local.class)}
    >
      {local.children}
      <span class={SLOTS.scale()} data-slot="activity-grid-scale">
        <span>{local.less ?? "Less"}</span>
        <span class={SLOTS.swatches()} aria-hidden="true">
          <span class={SLOTS.day()} data-level="0" />
          <span class={SLOTS.day()} data-level="1" />
          <span class={SLOTS.day()} data-level="2" />
          <span class={SLOTS.day()} data-level="3" />
          <span class={SLOTS.day()} data-level="4" />
        </span>
        <span>{local.more ?? "More"}</span>
      </span>
    </div>
  );
};
