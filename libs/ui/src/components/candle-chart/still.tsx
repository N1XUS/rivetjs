import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { candleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";
import { useCandles } from "./context.ts";

const SLOTS = candleChartVariants();

/** The picture of the server: the newest candles with their axes. It goes when the canvas has drawn. */
export const CandleChartStill = (): JSX.Element => {
  const { first, kind } = useCandles("CandleChart.Plot");
  return (
    <div aria-hidden="true" class={SLOTS.still()} data-candle-still="">
      {first.rows.map((row) => (
        <span class={SLOTS.row()} style={{ top: `${row.y}px` }}>
          <span class={SLOTS.value()}>{row.text}</span>
        </span>
      ))}
      <span
        class={SLOTS.tag()}
        data-direction={first.last.isUp ? "up" : "down"}
        style={{ top: `${first.last.y}px` }}
      >
        {first.tag}
      </span>
      <span class={SLOTS.frame()}>
        <svg class={SLOTS.picture()}>
          <path class={SLOTS.up()} d={first.volumeUp} data-volume="" />
          <path class={SLOTS.down()} d={first.volumeDown} data-volume="" />
          {untrack(kind) === "line" ? (
            <path class={SLOTS.line()} d={first.line} />
          ) : (
            <>
              <path class={SLOTS.up()} d={first.up} />
              <path class={SLOTS.down()} d={first.down} />
            </>
          )}
        </svg>
        {first.hours.map((hour) => (
          <span class={SLOTS.hour()} style={{ left: `calc(100% + ${hour.x}px)` }}>
            {hour.text}
          </span>
        ))}
      </span>
    </div>
  );
};
