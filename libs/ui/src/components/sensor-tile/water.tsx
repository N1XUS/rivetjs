import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { sensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useTile } from "./context.ts";

const SLOTS = sensorTileVariants();
/** Two waves that fit onto each other, so that the drawing can move by half of its width. */
const WAVE = "M0 12V6C60 -2 120 -2 180 6S300 14 360 6S480 -2 540 6S660 14 720 6V12Z";

/** Props of `SensorTile.Water`. It has no children: it is a drawing that moves. */
export type SensorTileWaterProps = ElementProps<"span">;

/** Rises in the tile while its alarm is of the kind `"water"`. Write it before the words. */
export const SensorTileWater = (props: SensorTileWaterProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { isFlooded } = useTile("SensorTile.Water").start();
  return (
    <span
      aria-hidden="true"
      data-slot="sensor-tile-water"
      {...rest}
      class={composeSlotClassName(SLOTS.pool, local.class)}
      data-sensor-pool=""
    >
      <span
        class={SLOTS.water()}
        data-sensor-water=""
        style={{ transform: `translateY(${isFlooded ? 0 : 100}%)` }}
      >
        <svg class={SLOTS.wave()} data-sensor-wave="" preserveAspectRatio="none" viewBox="0 0 720 12">
          <path d={WAVE} />
        </svg>
        <svg class={SLOTS.wave()} data-sensor-wave="" preserveAspectRatio="none" viewBox="0 0 720 12">
          <path d={WAVE} />
        </svg>
      </span>
    </span>
  );
};
