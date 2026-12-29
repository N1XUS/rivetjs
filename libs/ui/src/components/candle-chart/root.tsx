import { EDGE } from "@rivetjs/cdk/candle-chart";
import type { Candle } from "@rivetjs/cdk/candle-chart";
import { useLocale } from "@rivetjs/cdk/i18n";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { candleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";
import { createBehavior } from "./behavior.ts";
import { CandleChartBody } from "./body.tsx";
import { createCandles } from "./candles.ts";
import { CandleContext } from "./context.ts";
import type { CandleChartContextValue, CandleChartState } from "./context.ts";
import { drawFirstPicture, HEIGHT, markPlace } from "./first-picture.ts";
import { CandleChartHead } from "./head.tsx";
import { OWN_PROPS } from "./root-props.ts";
import type { CandleChartRootProps } from "./root-props.ts";
import { createWords } from "./words.ts";

const SLOTS = candleChartVariants();

/** Live prices as candles that join, come apart, pan, zoom and are read. */
export const CandleChartRoot = (props: CandleChartRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const nearestLocale = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const words = createWords(local, nearestLocale);
  const candles = createCandles(local);
  const reading = signal<Candle | null>(null);
  const isAway = signal(false);

  const behavior = createBehavior(local, { root, candles, words, reading, isAway });
  const { attach, destroy, hasBegun, refreshParts, update } = behavior;
  // Prices are live, so the canvas starts when it can be seen, not with the first touch.
  clientEffect(() => update(), { when: "visible" });
  onCleanup(destroy);

  const source = { props: local, candles, words };
  const first = untrack(() => drawFirstPicture(source));
  const chart: CandleChartState = {
    reading,
    price: candles.price,
    isAway,
    now: () => attach()?.now(),
    zoom: (by) => attach()?.zoom(by),
  };
  const context: CandleChartContextValue = {
    chart,
    candles,
    words,
    label: () => local.label,
    kind: () => local.kind ?? "candles",
    first,
    placeOf: (price, time) => untrack(() => markPlace(source, first.range, price, time)),
    attach,
    refresh: refreshParts,
    hasBegun,
  };
  return (
    <div
      data-slot="candle-chart"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-candle-chart=""
      data-kind={local.kind ?? "candles"}
      style={{
        "--candle-chart-height": `${local.height ?? HEIGHT}px`,
        "--candle-chart-axis": `${EDGE.right}px`,
        ...styleOf(local.style),
      }}
    >
      <Provider token={CandleContext} value={context}>
        {local.children ?? (
          <>
            <CandleChartHead />
            <CandleChartBody />
          </>
        )}
      </Provider>
    </div>
  );
};
