import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { sensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useTile } from "./context.ts";
import type { SensorTileState } from "./context.ts";

const SLOTS = sensorTileVariants();

/** Props of `SensorTile.Hours`, the line under the plot. */
export interface SensorTileHoursProps extends ElementProps<"span"> {
  /** What stands in its place. @default the hours, as the language writes them */
  children?: PartChildren<SensorTileState>;
}

/** The hours under the plot. */
export const SensorTileHours = (props: SensorTileHoursProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { hours, tile } = useTile("SensorTile.Hours");
  /** Our hours, each at its place in the time. */
  const ours = (): Content =>
    hours().map((hour) => (
      <span class={SLOTS.hour()} style={{ left: `max(${hour.share * 100}%, 1.7em)` }}>
        {hour.text}
      </span>
    ));
  return (
    <span
      aria-hidden="true"
      data-slot="sensor-tile-hours"
      {...rest}
      class={composeSlotClassName(SLOTS.hours, local.class)}
      data-long={hours().some(({ text }) => text.length > 2) ? "" : undefined}
      data-sensor-hours=""
    >
      {local.children === undefined ? (
        <>{ours()}</>
      ) : (
        renderChildren(local.children, { ...tile, defaultChildren: ours })
      )}
    </span>
  );
};
