import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { candleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { useCandles } from "./context.ts";
import { CandleChartStill } from "./still.tsx";

const SLOTS = candleChartVariants();

/** Props of the box that is dragged, zoomed and read. */
export interface CandleChartPlotProps extends PartProps<"div"> {
  /** On top of the chart: marks. @default NowButton */
  children?: Content;
}

/** The chart itself: the first picture, the canvas over it, and a range input for keys. */
export const CandleChartPlot = (props: CandleChartPlotProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPointerDown", "ref"]);
  const { attach, first, kind, refresh, words } = useCandles("CandleChart.Plot");
  return (
    <div
      data-slot="candle-chart-plot"
      {...rest}
      ref={(element) => {
        bindRef(element, local.ref as never);
        refresh();
      }}
      class={composeSlotClassName(SLOTS.plot, local.class)}
      data-candle-plot=""
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) attach()?.press(event);
      }}
    >
      <CandleChartStill />
      <canvas aria-hidden="true" class={SLOTS.canvas()} data-candle-canvas="" />
      {(["ink", "muted", "line", "up", "down", "accent", "surface"] as const).map((name) => (
        <span class={SLOTS.color()} data-candle-color={name} />
      ))}
      <input
        type="range"
        aria-label={words.label("chart")}
        class={SLOTS.input()}
        data-candle-input=""
        max={first.count}
        min={0}
        step={1}
        tabIndex={kind() === "table" ? -1 : 0}
        value={first.count}
        onBlur={() => attach()?.blur()}
        onInput={() => attach()?.input()}
        onKeyDown={(event) => attach()?.key(event)}
      />
      {local.children ?? <CandleChartNowButton />}
    </div>
  );
};

/** Props of the button that goes back to the newest candle. */
export interface CandleChartNowButtonProps extends Omit<ElementProps<"button">, "type"> {
  /** What stands on the button. @default `labels.now` */
  children?: Content;
}

/** On show while the newest candle is off to the right. */
export const CandleChartNowButton = (props: CandleChartNowButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const { chart, words } = useCandles("CandleChart.NowButton");
  return (
    <button
      type="button"
      data-slot="candle-chart-now"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.back, local.class)}
      data-candle-now=""
      onClick={(event) => {
        if (appFirst(local.onClick, event)) chart.now();
      }}
    >
      {local.children ?? words.label("now")}
    </button>
  );
};
