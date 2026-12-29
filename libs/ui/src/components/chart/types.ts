import type { JSX } from "@rivetjs/runtime/jsx-runtime";

/** One x value: the index key + a value per series (`null` / absent = no value: a gap in a line or area, no bar). */
export type ChartDatum = Record<string, string | number | null | undefined>;

/** One value under the pointer, for a tooltip of your own. */
export interface ChartPointItem {
  /** Key of the series, or of the segment. */
  key: string;
  /** Name of the series for people, its `label`. */
  name: string;
  /** The plain number, to calculate with. */
  value: number;
  /** The number as `valueFormatter` writes it. */
  formatted: string;
  /** CSS color that the series is drawn in. */
  color: string;
}

/** One hovered index (cartesian / radar) or segment (pie / radial), handed to a chart's `tooltip` render function. */
export interface ChartPoint {
  /** Index of the datum / segment. */
  index: number;
  /** The formatted index value (x label) or the segment / ring name. */
  label: string;
  /** One entry per series (pie / radial: the segment). */
  items: ChartPointItem[];
}

/** One line, area or set of bars, read from the same key of each datum. */
export interface ChartSeries {
  /** Key of the value in each datum. */
  key: string;
  /** Legend / tooltip label (default: the key). */
  label?: string;
  /** Any CSS colour (default: the palette `var(--chart-N)`). */
  color?: string;
  /** Dashed line (area / line outline; comparisons, targets). */
  dashed?: boolean;
}

/** What all charts with axes take. All of it is read once, when the chart is made. */
export interface CartesianChartProps extends Omit<JSX.IntrinsicElements["figure"], "children" | "class"> {
  /** The rows to draw, one per x value, in their order. */
  data: ChartDatum[];
  /** Key of the x value (category label) in each datum. */
  index: string;
  /** Which keys of the data are drawn, and how. */
  series: ChartSeries[];
  /** Height of the plot in px. @default 240 */
  height?: number;
  /** Formats y values (axis, tooltip). Default: `Intl.NumberFormat("en-US")`. */
  valueFormatter?: (value: number) => string;
  /** Formats the index value (x axis, tooltip title). */
  indexFormatter?: (value: string | number) => string;
  /** Lower bound of the y axis. @default 0 */
  minValue?: number;
  /** Upper bound of the y axis (default: from the data, rounded up to a nice tick). */
  maxValue?: number;
  /** Shows the names of the series above the plot. @default with more than one series */
  showLegend?: boolean;
  /** Shows a thin line at each tick of the value axis. @default true */
  showGrid?: boolean;
  /** Shows the labels below the plot. @default true */
  showXAxis?: boolean;
  /** Shows the labels beside the plot. @default true */
  showYAxis?: boolean;
  /** Shows the values of a point on hover and focus. @default true */
  showTooltip?: boolean;
  /** Custom tooltip content per index (e.g. a `ChartTooltip`). */
  tooltip?: (point: ChartPoint) => JSX.Element;
  /** Accessible name of the figure. */
  "aria-label"?: string;
  /** Added to our classes on the figure, and wins over them. */
  class?: string;
}

/** What an area chart takes besides the axes. */
export interface AreaChartProps extends CartesianChartProps {
  /** Curved without false peaks (`monotone`), or straight from point to point (`linear`). @default "monotone" */
  curve?: "monotone" | "linear";
  /** Stack the series (areas on top of each other). */
  stacked?: boolean;
  /** A dot on every data point (not only on hover). */
  showDots?: boolean;
  /** Draw a line straight across missing values instead of leaving a gap. @default false */
  connectNulls?: boolean;
}

/** What a line chart takes: an area chart that cannot be stacked. */
export type LineChartProps = Omit<AreaChartProps, "stacked">;

/** What a sparkline takes: an area chart without all that stands around it. */
export type SparklineProps = Omit<AreaChartProps, "showLegend" | "showGrid" | "showXAxis" | "showYAxis">;

/** What a bar chart takes besides the axes. */
export interface BarChartProps extends CartesianChartProps {
  /** Puts the bars of one category on top of each other. @default false */
  stacked?: boolean;
  /**
   * `vertical` (default): categories along the x axis, bars grow up. `horizontal`: categories down the side, bars grow
   * along the inline axis (Recharts `layout="vertical"`).
   */
  orientation?: "vertical" | "horizontal";
  /** Width of the category labels of a horizontal bar chart (any CSS length). @default "6rem" */
  categoryWidth?: string;
}
