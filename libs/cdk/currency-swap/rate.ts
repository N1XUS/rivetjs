// The rate as text and as a line. Pure, so the server writes the same markup.
import { cachedIntl } from "../i18n/intl-cache.ts";

/** Four decimals, five for a rate below a tenth, two from a thousand on. */
export function formatRate(rate: number, locale = "en-US"): string {
  const digits = rate >= 1000 ? 2 : rate < 0.1 ? 5 : 4;
  return cachedIntl(Intl.NumberFormat, locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(rate);
}

/** Room for the dot at the end and for half the line. */
const EDGE = 4;

/** Where the values stand in a box, the lowest at the bottom and the highest at the top. */
export function trendPoints(values: readonly number[], width: number, height: number): [x: number, y: number][] {
  const low = Math.min(...values);
  const range = Math.max(...values) - low;
  const step = values.length > 1 ? (width - 2 * EDGE) / (values.length - 1) : 0;
  const round = (value: number): number => Math.round(value * 10) / 10;
  return values.map((value, i) => [round(EDGE + i * step), round(range ? height - EDGE - ((value - low) / range) * (height - 2 * EDGE) : height / 2)]);
}

export const trendPath = (points: readonly (readonly [number, number])[]): string => (points.length ? `M${points.map(([x, y]) => `${x} ${y}`).join("L")}` : "");
