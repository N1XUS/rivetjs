/** Writes a share as a CSS length, with three decimals at most. */
export const pct = (n: number): string => `${Math.round(n * 1000) / 1000}%`;

/** The side with more room. `--chart-x` tells the styles how much room that is, so the tooltip moves in where it does not fit. */
export const sideOf = (x: number): "start" | "end" => (x > 50 ? "start" : "end");

/** Spreads points from edge to edge, in percent of the plot. A single one stands in the middle. */
export const pointPlaces =
  (count: number) =>
  (i: number): number =>
    count <= 1 ? 50 : (i / (count - 1)) * 100;

/** Finds the middle of each of `count` equal bands, in percent of the plot. */
export const bandPlaces =
  (count: number) =>
  (i: number): number =>
    ((i + 0.5) / Math.max(1, count)) * 100;
