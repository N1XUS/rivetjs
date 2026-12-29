import type { Candle } from "@rivetjs/cdk/candle-chart";
import { untrack } from "@rivetjs/reactivity";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { candleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { useCandles } from "./context.ts";

const SLOTS = candleChartVariants();

/** Props of the row above the chart. */
export interface CandleChartHeadProps extends PartProps<"div"> {
  /** Write `Now` in it, and beside it what chooses the size and the kind. @default Now */
  children?: Content;
}

/** The row above the chart, with room for controls of the app. */
export const CandleChartHead = (props: CandleChartHeadProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="candle-chart-head"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.head, local.class)}
    >
      {local.children ?? <CandleChartNow />}
    </div>
  );
};

/** Props of the block with the price now. */
export interface CandleChartNowProps extends PartProps<"div"> {
  /** What says how it stands now. @default Price and Note */
  children?: Content;
}

/** Holds the price now and the words under it. */
export const CandleChartNow = (props: CandleChartNowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.now, local.class)}>
      {local.children ?? (
        <>
          <CandleChartPrice />
          <CandleChartNote />
        </>
      )}
    </div>
  );
};

/** Props of the price. The chart writes its digits: it takes no children. */
export interface CandleChartPriceProps extends ElementProps<"span"> {}

/** The newest price. Its digits turn when it changes. */
export const CandleChartPrice = (props: CandleChartPriceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { first, refresh } = useCandles("CandleChart.Price");
  return (
    <span
      data-slot="candle-chart-price"
      {...rest}
      ref={(element) => {
        bindRef(element, local.ref as never);
        refresh();
      }}
      class={composeSlotClassName(SLOTS.price, local.class)}
      data-candle-price=""
    >
      {first.price}
    </span>
  );
};

/** What the function child of `Note` gets. */
export interface CandleChartNoteState {
  /** The candle that is read, `null` without one. */
  candle: () => Candle | null;
}

/** Props of the words under the price. */
export interface CandleChartNoteProps extends ElementProps<"span"> {
  /** Words of yours, or a function that gets the candle. @default the candle that is read, else `label` */
  children?: PartChildren<CandleChartNoteState>;
}

/** Says what is read, or what the chart shows. The chart writes it, unless the app does. */
export const CandleChartNote = (props: CandleChartNoteProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { chart, label, refresh } = useCandles("CandleChart.Note");
  return (
    <span
      data-slot="candle-chart-note"
      {...rest}
      ref={(element) => {
        bindRef(element, local.ref as never);
        refresh();
      }}
      class={composeSlotClassName(SLOTS.note, local.class)}
      data-candle-note={local.children === undefined ? "" : undefined}
    >
      {local.children === undefined
        ? untrack(label)
        : renderChildren(local.children, { candle: chart.reading })}
    </span>
  );
};
