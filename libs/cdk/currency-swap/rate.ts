import { cachedIntl } from "../i18n/intl-cache.ts";

/** Room for the dot at the end and for half the line. */
const EDGE = 4;

/** Writes a rate: four decimals, five for a rate below a tenth, two from a thousand on. */
export function formatRate(rate: number, locale = "en-US"): string {
  const digits = decimalsOf(rate);
  const format = { minimumFractionDigits: digits, maximumFractionDigits: digits };
  return cachedIntl(Intl.NumberFormat, locale, format).format(rate);
}

/** Tells how many decimals a rate needs to say something. */
const decimalsOf = (rate: number): number => {
  if (rate >= 1000) return 2;
  return rate < 0.1 ? 5 : 4;
};

/** Finds where the values stand in a box, the lowest at the bottom and the highest at the top. */
export function trendPoints(
  values: readonly number[],
  width: number,
  height: number,
): [x: number, y: number][] {
  const low = Math.min(...values);
  const range = Math.max(...values) - low;
  const step = values.length > 1 ? (width - 2 * EDGE) / (values.length - 1) : 0;
  /** Rounds to a tenth of a pixel, which keeps the markup short. */
  const round = (value: number): number => Math.round(value * 10) / 10;
  /** The height of a value in the box. Days without a change lie in the middle. */
  const yOf = (value: number): number =>
    range ? height - EDGE - ((value - low) / range) * (height - 2 * EDGE) : height / 2;
  return values.map((value, i) => [round(EDGE + i * step), round(yOf(value))]);
}

/** Writes places as the `d` of a path with straight lines between them. */
export const trendPath = (points: readonly (readonly [number, number])[]): string =>
  points.length ? `M${points.map(([x, y]) => `${x} ${y}`).join("L")}` : "";
