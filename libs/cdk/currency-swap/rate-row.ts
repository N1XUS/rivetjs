import { clamp, reducesMotion } from "../gestures/index.tsx";
import { decimalSign } from "../money/index.tsx";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { readText, writeText } from "../text-transition/stage.ts";
import { trendLine } from "./line.ts";
import type { TrendLine } from "./line.ts";
import type { CurrencyParts } from "./parts.ts";
import { playSpring } from "./play-spring.ts";
import { formatRate, trendPoints } from "./rate.ts";
import { currentRate } from "./sides.ts";
import type { SidePair } from "./sides.ts";
import type { CurrencySwapOptions } from "./types.ts";

const NEXT_DIGIT = 26;
const UNIT = { stiffness: 420, damping: 34 };

/** Shows the rate, the codes beside it and the line of the last days. */
export function createRateRow(parts: CurrencyParts, sides: SidePair, options: CurrencySwapOptions) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** The path that `line` bends. An app may draw another one. */
  let path: SVGPathElement | null | undefined;
  let line: TrendLine | undefined;

  /** Writes the codes beside the rate, and lets those that changed come up. */
  const writeUnits = (): void => {
    for (const unit of parts.units) {
      const { currency } = unit.dataset.currencyUnit === "to" ? sides.receiving : sides.paying;
      if (readText(unit) === currency) continue;
      writeText(unit, currency);
      playSpring(unit, UNIT, 0, (at) => ({
        opacity: clamp(at, 0, 1),
        transform: `translateY(${5 * (1 - at)}px)`,
      }));
    }
  };

  /** Rolls the digits to the present rate. */
  const writeRate = (rate: number): void => {
    const { rate: element } = parts;
    if (!element) return;
    const decimal = decimalSign(options.locale);
    const text = formatRate(rate, options.locale);
    rollNumber(element, text, { motion: "step", stagger: NEXT_DIGIT, decimal, value: rate });
  };

  /** Bends the line to the last days of the present currencies. */
  const drawTrend = (): void => {
    const { line: drawing } = parts;
    const next = drawing?.querySelector("path");
    if (next !== path) {
      line?.stop();
      path = next;
      line = next ? trendLine(next, drawing!.querySelector("circle")) : undefined;
    }
    const values = line && options.trend?.(sides.paying.currency, sides.receiving.currency);
    if (!values) return;
    const [, , width, height] = drawing!.getAttribute("viewBox")!.split(" ").map(Number);
    line!.to(trendPoints(values, width!, height!));
  };

  return {
    /** Shows the present rate after a delay, and the line too when the currencies are new. */
    show(delay: number, isNewPair: boolean): void {
      clearTimeout(timer);
      /** Reads the rate when its turn has come, not before. */
      const run = (): void => {
        timer = undefined;
        const rate = currentRate(sides, options);
        writeUnits();
        writeRate(rate);
        if (isNewPair) drawTrend();
      };
      if (delay && !reducesMotion()) timer = setTimeout(run, delay);
      else run();
    },

    /** Tells whether a new rate is about to be shown. */
    isWaiting: (): boolean => timer !== undefined,

    /** Forgets a waiting rate and ends every motion of the row. */
    destroy(): void {
      clearTimeout(timer);
      line?.stop();
      if (parts.rate) stopNumberRoll(parts.rate);
    },
  };
}
