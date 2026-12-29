import { computed } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { placesOf } from "./places.ts";
import { SLOTS } from "./slots.ts";

/** Props of `DeviceTile.History`, bars for the last hours or days. */
export interface DeviceTileHistoryProps extends ElementProps<"div"> {
  /** What it says in one sentence, for a screen reader: "Power of the last 24 hours". */
  "aria-label": string;
  /** How much, oldest first, in any unit. The last one is now. */
  values: readonly number[];
  /** Words under the bars, spread from the first to the last. */
  labels?: readonly string[];
}

/** Bars from the oldest to the newest, as high as their share of the largest. */
export const DeviceTileHistory = (props: DeviceTileHistoryProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "labels", "values"]);
  /** The largest value, which has the highest bar. */
  const top = (): number => Math.max(...local.values, 0) || 1;
  /** The height of a bar in percent, never too low to be seen. */
  const height = (i: number): number => Math.max(3, ((local.values[i] ?? 0) / top()) * 100);
  // Bars by their place: another value moves a bar, it is not made again.
  const count = computed(() => local.values.length);
  return (
    <div
      role="img"
      data-slot="device-tile-history"
      {...rest}
      class={composeSlotClassName(SLOTS.history, local.class)}
    >
      <span class={SLOTS.bars()}>
        {placesOf(count()).map((i) => (
          <i class={SLOTS.bar()} style={{ height: `${height(i)}%`, "--device-tile-index": String(i) }} />
        ))}
      </span>
      {local.labels ? (
        <span class={SLOTS.hours()}>
          {local.labels.map((label) => (
            <span>{label}</span>
          ))}
        </span>
      ) : null}
    </div>
  );
};
