// A made-up market. Everything is worked out from a counter, so the server and the browser say the same.
import type { BookLevel } from "@rivetjs/ui/order-book";
import type { Candle } from "@rivetjs/ui/candle-chart";
import type { PriceTickerItem } from "@rivetjs/ui/price-ticker";

export const MINUTE = 60_000;
/** Candles before the first live one. */
export const PAST = 300;
/** Prices per candle. */
const TICKS = 40;
const START = Date.UTC(2026, 11, 24, 9);

export const COMPANIES = [
  { id: "fern", name: "Fern & Co", description: "Milan", open: 47.27, base: 48.1, swing: 0.011, shift: 0 },
  { id: "kilo", name: "Kilo Grid", description: "Milan", open: 212.2, base: 212.9, swing: 0.007, shift: 40 },
  { id: "moss", name: "Alder Moss", description: "Oslo", open: 16.37, base: 16.1, swing: 0.013, shift: 90 },
];
export type Company = (typeof COMPANIES)[number];

/** The price at a moment, counted in ticks; before 0 is the past. */
export const priceAt = ({ base, swing, shift }: Company, tick: number): number => {
  const t = tick / TICKS + shift;
  return base * (1 + swing * (0.6 * Math.sin(t / 17) + 0.3 * Math.sin(t / 4.3) + 0.14 * Math.sin(t * 2.7)));
};

function candle(company: Company, minute: number, until = (minute + 1) * TICKS): Candle {
  const from = minute * TICKS;
  const prices = Array.from({ length: Math.floor((until - from) / 4) + 1 }, (_, i) => priceAt(company, from + i * 4));
  prices.push(priceAt(company, until));
  const wick = company.base * 0.0006;
  return {
    time: START + (minute + PAST) * MINUTE,
    open: prices[0]!,
    close: prices.at(-1)!,
    high: Math.max(...prices) + wick * (1 + Math.sin(minute * 1.7)),
    low: Math.min(...prices) - wick * (1 + Math.cos(minute * 2.3)),
    volume: 40 + 30 * Math.sin(minute * 1.3) * Math.cos(minute * 0.7),
  };
}
export const past = (company: Company): Candle[] => Array.from({ length: PAST }, (_, i) => candle(company, i - PAST));
export const live = (company: Company, tick: number): Candle => candle(company, Math.floor(tick / TICKS), tick);

export const quotes = (tick: number): PriceTickerItem[] =>
  COMPANIES.map((company) => ({
    ...company,
    price: priceAt(company, tick),
    history: Array.from({ length: 24 }, (_, i) => priceAt(company, (i - 24) * 60)),
  }));

/** Six levels around the price. What waits on them changes a little all the time; `taken` is gone from the best ones. */
export function side(company: Company, tick: number, by: 1 | -1): BookLevel[] {
  const cent = company.base > 100 ? 0.05 : 0.01;
  const best = Math.round(priceAt(company, tick) / cent) + by;
  return Array.from({ length: 6 }, (_, i) => {
    const level = best + by * i;
    return { price: Number((level * cent).toFixed(2)), amount: 4 + ((level * 37) % 11) + (Math.floor((tick + level * 7) / 25) % 3) };
  });
}
