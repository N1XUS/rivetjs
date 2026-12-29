import { attachCandleChart } from "@rivetjs/cdk/candle-chart";
import type { Candle, CandleChartController, CandleChartOptions } from "@rivetjs/cdk/candle-chart";
import { ownPart } from "@rivetjs/cdk/gestures";
import { decimalSign } from "@rivetjs/cdk/money";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { CandleData } from "./candles.ts";
import type { OwnProps } from "./root-props.ts";
import type { CandleWords } from "./words.ts";

/** What the root holds and the cdk reads or writes. */
interface BehaviorSource {
  /** The element of the root, once it is there. */
  root: () => HTMLElement | undefined;
  /** The candles of the app. */
  candles: CandleData;
  /** Writes prices and times in the language of the app. */
  words: CandleWords;
  /** The candle that is read, for the parts. */
  reading: Signal<Candle | null>;
  /** Whether the newest candle is off to the right. */
  isAway: Signal<boolean>;
}

/** The cdk on the root. It is attached when the chart is seen, or by the first touch. */
export interface CandleBehavior {
  /** Attaches it, unless that has been done or there is no plot. */
  attach: () => CandleChartController | undefined;
  /** Hands on new prices. Reads every prop that changes the picture. */
  update: () => void;
  /** There is another part to look at, once this run is over. */
  refreshParts: () => void;
  /** Whether somebody has tried to attach it already. */
  hasBegun: () => boolean;
  /** Lets go of the root, if it was ever attached. */
  destroy: () => void;
}

/** Joins the cdk with the props of the app and the signals the parts read. */
export function createBehavior(props: OwnProps, source: BehaviorSource): CandleBehavior {
  const { root, candles, words, reading, isAway } = source;
  let chart: CandleChartController | undefined;
  /** The plot the controller holds. An app may take it away and draw it again. */
  let held: Element | undefined;
  let hasBegun = false;
  let isGone = false;

  /** Reads a candle out, with its time and prices. */
  const read = (candle: Candle): string => words.candle(candle, candles.step());
  const options: CandleChartOptions = {
    get data() {
      return untrack(() => props.data);
    },
    get last() {
      return untrack(() => props.last);
    },
    get size() {
      return untrack(() => props.size);
    },
    get isLine() {
      return untrack(() => props.kind === "line");
    },
    get decimal() {
      return untrack(() => decimalSign(words.locale()));
    },
    get isSilent() {
      return untrack(() => props.isSilent);
    },
    format: (price) => untrack(() => words.fullPrice(price)),
    formatPrice: (price) => untrack(() => words.price(price)),
    formatAxis: (price, step) => untrack(() => words.axisPrice(price, step)),
    formatTime: (time, step) => untrack(() => words.clock(time, step)),
    note: (candle) => untrack(() => (candle ? read(candle) : (props.label ?? ""))),
    describe: (candle) => untrack(() => read(candle)),
    onRead(candle) {
      reading.set(candle);
      props.onRead?.(candle);
    },
    onAway: (next) => isAway.set(next),
  };
  const behavior: CandleBehavior = {
    attach: () =>
      untrack(() => {
        const element = root();
        hasBegun = true;
        const plot = (element && ownPart(element, "[data-candle-chart]", "[data-candle-plot]")) ?? undefined;
        if (plot !== held) {
          chart?.destroy();
          chart = undefined;
          held = plot;
        }
        if (!element || !plot) return undefined;
        return (chart ??= attachCandleChart(element, options));
      }),
    update() {
      const { currency, data, digits, kind, label, last, size } = props;
      void [data, last, size, kind, digits, currency, words.locale(), label];
      behavior.attach()?.refresh();
    },
    refreshParts() {
      // The part is in the page after this run. Before the chart is seen nothing has begun, and it finds everything by itself.
      if (hasBegun) queueMicrotask(() => void (isGone || behavior.attach()?.refresh()));
    },
    hasBegun: () => hasBegun,
    destroy() {
      isGone = true;
      chart?.destroy();
    },
  };
  return behavior;
}
