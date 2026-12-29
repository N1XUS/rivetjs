import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { pct, pointPlaces, sideOf } from "./place.ts";
import { hasValue, nameOf, pointOf, rowsOf } from "./prepare.ts";
import type { Prepared, PreparedRow, TooltipRow } from "./prepare.ts";
import type { CartesianChartProps } from "./types.ts";

/** A dot on a line, at the value of one series. */
interface Dot {
  /** Distance from the left edge of the plot. */
  left: string;
  /** Distance from the top edge of the plot. */
  top: string;
  /** CSS color of the series. */
  color: string;
}

/** The strip of the plot around one x value, which shows its tooltip on hover and focus. */
interface Strip {
  /** Distance of the strip from the left edge of the plot. */
  left: string;
  /** Width of the strip: half of the way to each neighbour. */
  width: string;
  /** Place of the x value inside the strip, which is not the middle at the edges. */
  inner: string;
  /** Place of the x value in the plot in whole percent, for the styles to place the tooltip. */
  x: number;
  /** Side of the point that has more room for the tooltip. */
  side: "start" | "end";
  /** Name of the strip for screen readers, with all values. */
  name: string;
  /** Title of the tooltip, the formatted x value. */
  title: string;
  /** Dots that appear with the tooltip. */
  dots: Dot[];
  /** Rows of our own tooltip. */
  rows: TooltipRow[];
  /** Tooltip of the app, in place of the rows. */
  custom: JSX.Element | undefined;
}

/** Works out the strip of one x value and what its tooltip shows. */
export function stripOf(
  p: Prepared,
  i: number,
  isStacked: boolean,
  tooltip: CartesianChartProps["tooltip"],
): Strip {
  const row = p.rows[i]!;
  const count = p.rows.length;
  const step = count <= 1 ? 100 : 100 / (count - 1);
  const x = pointPlaces(count)(i);
  const left = Math.max(0, x - step / 2);
  const width = Math.min(100, x + step / 2) - left;
  return {
    left: pct(left),
    width: pct(width),
    inner: pct(width === 0 ? 50 : ((x - left) / width) * 100),
    x: Math.round(x),
    side: sideOf(x),
    name: nameOf(p, row),
    title: row.label,
    dots: dotsOfRow(p, i, isStacked).filter((_, series) => hasValue(row, series)),
    rows: rowsOf(p, row),
    custom: tooltip?.(pointOf(p, row, i)),
  };
}

/** Lists the dots that always show. In a stack a missing value has one too, as it counts as 0 there. */
export const dotsOf = (p: Prepared, isStacked: boolean): Dot[] =>
  p.rows.flatMap((row, i) =>
    dotsOfRow(p, i, isStacked).filter((_, series) => isStacked || hasValue(row, series)),
  );

/** Places a dot for every series at one x value, also for missing values. */
function dotsOfRow(p: Prepared, i: number, isStacked: boolean): Dot[] {
  const row: PreparedRow = p.rows[i]!;
  const left = pct(pointPlaces(p.rows.length)(i));
  const heights = isStacked ? row.sums : row.values;
  return heights.map((value, series) => ({ left, top: pct(p.y(value)), color: p.colors[series]! }));
}
