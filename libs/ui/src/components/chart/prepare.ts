import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";

import { extent, niceTicks, numeric } from "./chart-math.ts";
import type { CartesianChartProps, ChartDatum, ChartPoint, ChartSeries } from "./types.ts";

/** Number of colors in the palette `--chart-1` to `--chart-6`. */
const COLORS = 6;
/** About how many steps the value axis has. */
const VALUE_STEPS = 4;

/** One x value with its numbers, in the order of the series. */
export interface PreparedRow {
  /** The x value as it is written on the axis. */
  label: string;
  /** One number per series; a missing value is 0 here. */
  values: number[];
  /** Each value added to the ones before it, for stacked charts. */
  sums: number[];
  /** Whether each series has a value here. Left out means that all have one. */
  has?: boolean[];
}

/** The data of a chart, ready to be drawn. */
export interface Prepared {
  /** The x values, in the order of the data. */
  rows: PreparedRow[];
  /** Round values for the labels of the value axis. */
  ticks: number[];
  /** Value at the lower end of the axis. */
  min: number;
  /** Value at the upper end of the axis. */
  max: number;
  /** Turns a value into its distance from the top of the plot, in percent. */
  y: (v: number) => number;
  /** Writes a value for people, on the axis and in tooltips. */
  format: (v: number) => string;
  /** CSS color of each series. */
  colors: string[];
  /** Name of each series for people. */
  labels: string[];
  /** Key of each series in the data. */
  keys: string[];
}

/** One line of a tooltip or legend: a color, a name and a value. */
export interface TooltipRow {
  /** Name of the series or segment. */
  label: string;
  /** Its value, already formatted for people. */
  value: string;
  /** CSS color of the swatch in front. */
  color: string;
}

/** Picks the color of a series: its own, or the next one of the palette. */
export const colorOf = (series: Pick<ChartSeries, "color">, i: number): string =>
  series.color ?? `var(--chart-${(i % COLORS) + 1})`;

/** Writes a number the English way when the app gives no `valueFormatter`. */
export const defaultFormat = (v: number): string => cachedIntl(Intl.NumberFormat, "en-US").format(v);

/** Reads the data of a chart and lays out its value axis. */
export function prepare(props: CartesianChartProps, stacked: boolean): Prepared {
  const { series } = props;
  const indexFormat = props.indexFormatter ?? String;
  const rows = props.data.map((datum) => rowOf(datum, series, indexFormat(datum[props.index] ?? "")));

  const [low, top] = extent(drawnValues(rows, stacked), props.minValue ?? 0);
  const high = props.maxValue ?? Math.max(top, low + 1);
  const ticks = niceTicks(low, high, VALUE_STEPS);
  const min = ticks[0]!;
  const max = props.maxValue ?? ticks[ticks.length - 1]!;
  const prepared: Prepared = {
    rows,
    ticks: ticks.filter((tick) => tick <= max),
    min,
    max,
    y: (v) => 100 - ((v - min) / (max - min || 1)) * 100,
    format: props.valueFormatter ?? defaultFormat,
    colors: series.map(colorOf),
    labels: series.map((s) => s.label ?? s.key),
    keys: series.map((s) => s.key),
  };
  return prepared;
}

/** Reads the numbers of one datum and adds them up for stacked charts. */
function rowOf(datum: ChartDatum, series: ChartSeries[], label: string): PreparedRow {
  const numbers = series.map((s) => numeric(datum[s.key]));
  const values = numbers.map((v) => v ?? 0);
  let sum = 0;
  return { label, values, sums: values.map((v) => (sum += v)), has: numbers.map((v) => v !== undefined) };
}

/** Goes through the values that have to fit on the axis. A missing one counts only in a stack, as 0. */
function* drawnValues(rows: PreparedRow[], stacked: boolean): Iterable<number> {
  for (const row of rows)
    for (let i = 0; i < row.values.length; i++)
      if (stacked || hasValue(row, i)) yield stacked ? row.sums[i]! : row.values[i]!;
}

/** Whether series `i` has a value in `row` (prepared rows of other charts carry no `has`). */
export const hasValue = (row: PreparedRow, i: number): boolean => row.has?.[i] !== false;

/** Gathers the point for the `tooltip` function of the app, without the series that have no value. */
export function pointOf(p: Prepared, row: PreparedRow, index: number): ChartPoint {
  const items = row.values.flatMap((value, i) =>
    hasValue(row, i)
      ? [{ key: p.keys[i]!, name: p.labels[i]!, value, formatted: p.format(value), color: p.colors[i]! }]
      : [],
  );
  return { index, label: row.label, items };
}

/** Lists the rows of our own tooltip, without the series that have no value. */
export const rowsOf = (p: Prepared, row: PreparedRow): TooltipRow[] =>
  row.values.flatMap((v, i) =>
    hasValue(row, i) ? [{ label: p.labels[i]!, value: p.format(v), color: p.colors[i]! }] : [],
  );

/** Names a point for screen readers: its x value with all values. */
export function nameOf(p: Prepared, row: PreparedRow): string {
  const values = row.values.flatMap((v, i) => (hasValue(row, i) ? [`${p.labels[i]} ${p.format(v)}`] : []));
  return `${row.label}: ${values.length ? values.join(", ") : "no data"}`;
}
