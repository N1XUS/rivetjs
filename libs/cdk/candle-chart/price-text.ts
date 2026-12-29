import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import type { Brush } from "./brush.ts";
import type { CandleParts } from "./parts.ts";
import type { CandleSeries } from "./series.ts";
import type { CandleChartOptions } from "./types.ts";

/** The newest price as text above the chart. */
export interface PriceText {
  /** Lets the digits roll to the newest price. Call it once per frame at most. */
  write(): void;
  /** Ends a roll that is still going on. */
  stop(): void;
}

/** What the text is written from. */
interface PriceTextContext {
  /** The parts, where the element may come later. */
  parts: CandleParts;
  /** The candles, whose last one has the price. */
  series: CandleSeries;
  /** Writes a price in the words of the app. */
  options: CandleChartOptions;
  /** Colours for a price that rose or fell. */
  brush: Brush;
}

/** Creates the text. The first price is in the markup already, so the first roll starts from it. */
export function createPriceText({ parts, series, options, brush }: PriceTextContext): PriceText {
  let element = parts.find("price");
  let written = "";
  let shown = series.base.at(-1)?.close;

  /** Finds the element again. Another one does not roll from what the old one said. */
  const findElement = (): void => {
    const found = parts.find("price");
    if (found === element) return;
    if (element) stopNumberRoll(element);
    element = found;
    written = "";
    shown = undefined;
  };
  const priceText: PriceText = {
    write() {
      findElement();
      const price = series.base.at(-1)?.close;
      if (!element || price === undefined) return;
      const text = options.format(price);
      if (text === written) return;
      const direction = Math.sign(price - (shown ?? price));
      if (direction) element.dataset.direction = direction > 0 ? "up" : "down";
      rollNumber(element, text, {
        value: price,
        previousValue: shown,
        decimal: options.decimal ?? ".",
        motion: "step",
        tint: direction < 0 ? brush.color.down : brush.color.up,
      });
      written = text;
      shown = price;
    },
    stop() {
      if (element) stopNumberRoll(element);
    },
  };
  return priceText;
}
