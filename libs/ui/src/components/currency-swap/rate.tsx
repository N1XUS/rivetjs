import { formatRate, trendPath, trendPoints } from "@rivetjs/cdk/currency-swap";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { currencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { useSwap } from "./context.ts";
import { CurrencySwapHold } from "./hold.tsx";
import type { DivProps, SpanProps } from "./props.ts";

const SLOTS = currencySwapVariants();

/** The box the line of the last days is drawn in. */
const TREND = { width: 96, height: 40 };

/** Props of the row under the sides. */
export interface CurrencySwapRateProps extends DivProps {
  /** The parts of the row, or anything of yours. @default Quote, Hold under it, Trend beside them */
  children?: Content;
}

/** The row with the rate, how long it is held, and its last days. */
export const CurrencySwapRate = (props: CurrencySwapRateProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { holdFor } = useSwap("CurrencySwap.Rate");
  return (
    <div
      data-slot="currency-swap-rate"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.rate, local.class)}
    >
      {local.children ?? (
        <>
          <span class={SLOTS.words()}>
            <CurrencySwapQuote />
            {holdFor() ? <CurrencySwapHold /> : null}
          </span>
          <CurrencySwapTrend />
        </>
      )}
    </div>
  );
};

/** What the function child of `CurrencySwap.Quote` gets. */
export interface CurrencyQuoteState {
  /** How much of `to` one `from` is. */
  rate: () => number;
  /** The whole sentence: `1 EUR = 1.0860 USD` */
  text: () => string;
}

/** Props of the sentence with the rate. */
export interface CurrencySwapQuoteProps extends Omit<SpanProps, "children"> {
  /** Words of yours, or a function that gets the rate. @default `1 EUR = 1.0860 USD` */
  children?: Content | ((state: CurrencyQuoteState) => Content);
}

/** Says what one of the paid currency is worth. */
export const CurrencySwapQuote = (props: CurrencySwapQuoteProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { locale, swap } = useSwap("CurrencySwap.Quote");
  const first = untrack(() => ({ ...swap.value(), rate: formatRate(swap.rate(), locale()) }));
  const quote: CurrencyQuoteState = {
    rate: swap.rate,
    text: () => `1 ${swap.value().from} = ${formatRate(swap.rate(), locale())} ${swap.value().to}`,
  };
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.quote, local.class)}>
      {local.children === undefined ? (
        <>
          1{" "}
          <span class={SLOTS.unit()} data-currency-unit="from">
            {first.from}
          </span>{" "}
          ={" "}
          <span class={SLOTS.number()} data-currency-rate="">
            {first.rate}
          </span>{" "}
          <span class={SLOTS.unit()} data-currency-unit="to">
            {first.to}
          </span>
        </>
      ) : (
        renderChildren(local.children, quote)
      )}
    </span>
  );
};

/** The line of the last days, from `trend`. Nothing without it. */
export interface CurrencySwapTrendProps extends Omit<
  JSX.IntrinsicElements["svg"],
  "class" | "children" | "viewBox"
> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Draws the rate of the last days as a small line. */
export const CurrencySwapTrend = (props: CurrencySwapTrendProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { swap, trend } = useSwap("CurrencySwap.Trend");
  const first = untrack(() => {
    const { from, to } = swap.value();
    const values = trend()?.(from, to);
    return values && trendPoints(values, TREND.width, TREND.height);
  });
  return (
    <>
      {first ? (
        <svg
          aria-hidden="true"
          {...rest}
          ref={local.ref}
          class={composeSlotClassName(SLOTS.line, local.class)}
          data-currency-line=""
          viewBox={`0 0 ${TREND.width} ${TREND.height}`}
        >
          <path d={trendPath(first)} />
          <circle cx={first.at(-1)?.[0]} cy={first.at(-1)?.[1]} r="3.5" />
        </svg>
      ) : null}
    </>
  );
};
