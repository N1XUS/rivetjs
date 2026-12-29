import { untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { candleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { keptStyle } from "../../utils/kept-style.ts";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useCandles } from "./context.ts";

const SLOTS = candleChartVariants();

/** Props of something of yours on the chart. */
export interface CandleChartMarkProps extends PartProps<"div"> {
  /** It stands at this price. Without `time` it is a row across the chart. */
  price?: number;
  /** It stands at the candle of this moment, in milliseconds. Without `price` it is a column as high as the chart. */
  time?: number;
  /** What stands there: a line, a pill, an icon. */
  children?: Content;
}

/** Something of yours on the chart: what you paid, an alarm, news. It goes with the chart and is hidden while it is out of sight. */
export const CandleChartMark = (props: CandleChartMarkProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "price", "ref", "style", "time"]);
  const { hasBegun, placeOf, refresh } = useCandles("CandleChart.Mark");
  const element = createRef<HTMLDivElement>();
  const first = untrack(() => ({ ...placeOf(local.price, local.time), transform: "none" }));
  // The chart draws only when something is new.
  clientEffect(
    () => {
      void [local.price, local.time];
      refresh();
    },
    { when: "visible" },
  );
  return (
    <div
      data-slot="candle-chart-mark"
      {...rest}
      ref={(node) => {
        bindRef(node, element as never);
        bindRef(node, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.mark, local.class)}
      data-candle-mark=""
      data-price={local.price}
      data-time={local.time}
      style={{ ...styleOf(local.style), ...keptStyle(untrack(element), first) }}
      // The chart gives it its place with the next frame.
      hidden={untrack(hasBegun)}
    >
      {local.children}
    </div>
  );
};
