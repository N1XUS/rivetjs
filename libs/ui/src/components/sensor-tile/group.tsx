import { createSensorTime } from "@rivetjs/cdk/sensor-tile";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { sensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { GroupContext } from "./context.ts";
import type { SensorGroup } from "./context.ts";
import { DAY } from "./timeline.ts";

const SLOTS = sensorTileVariants();

/** Props of `SensorTile.Group`. Its children are `SensorTile`s, as direct children. */
export interface SensorTileGroupProps extends PartProps<"div"> {
  /** The moment the tiles end at, in milliseconds since 1970. */
  now: number;
  /** How far they go back, in milliseconds. @default 24 hours */
  span?: number;
  /** Where the home is: `"Europe/Kyiv"`. @default "UTC" */
  timeZone?: string;
  /** The moment somebody reads on any of the tiles, `null` when it is now again: for one time over all of them. */
  onScrub?: (at: number | null) => void;
}

/** Tiles that are read at the same moment, and that make room for one with an alarm. */
export const SensorTileGroup = (props: SensorTileGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "now", "onScrub", "span", "timeZone"]);
  const isReading = signal(false);
  const time = createSensorTime((next) => isReading.set(next));
  /** The moment at a share of the time of the group. */
  const momentAt = (share: number): number => local.now - (1 - share) * (local.span ?? DAY);
  time.join({
    pose: () => [],
    say: (share, isEarlier) => untrack(() => local.onScrub?.(isEarlier ? momentAt(share) : null)),
  });
  onCleanup(() => time.destroy());
  const group: SensorGroup = {
    get now() {
      return local.now;
    },
    get span() {
      return local.span;
    },
    get timeZone() {
      return local.timeZone;
    },
    time,
    isReading: () => isReading(),
  };
  return (
    <Provider token={GroupContext} value={group}>
      <div
        role="group"
        data-slot="sensor-tile-group"
        {...rest}
        class={composeSlotClassName(SLOTS.group, local.class)}
        data-sensor-group=""
      >
        {local.children}
      </div>
    </Provider>
  );
};
