import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chartVariants } from "../../../styles/src/components/chart/index.ts";
import type { ChartVariants } from "../../../styles/src/components/chart/index.ts";
import { labelIndices } from "./chart-math.ts";
import { pct } from "./place.ts";
import type { Prepared } from "./prepare.ts";
import type { BarChartProps, CartesianChartProps } from "./types.ts";

const SLOTS = chartVariants();

/** The most labels below a plot, and the most of them on a narrow one. */
const LABELS = { wide: 7, narrow: 4 };
/** Height of the plot in px when the app gives none. */
const HEIGHTS = { chart: 240, sparkline: 48 };

/** Options of all charts with axes. They never become attributes of the `<figure>`. */
const OPTIONS = new Set([
  "data",
  "index",
  "series",
  "height",
  "valueFormatter",
  "indexFormatter",
  "minValue",
  "maxValue",
  "showLegend",
  "showGrid",
  "showXAxis",
  "showYAxis",
  "showTooltip",
  "tooltip",
  "class",
  "kind",
  "curve",
  "stacked",
  "showDots",
  "connectNulls",
  "orientation",
  "categoryWidth",
]);

/** A label beside or below the plot. */
interface AxisLabel {
  /** The text of the label, already formatted. */
  label: string;
  /** Distance from the top of the plot, on the axis beside it. */
  top?: string;
  /** Distance from the left edge, for places that are the same in every language. */
  left?: string;
  /** Distance from the side where a line of text begins. */
  start?: string;
  /** Whether a narrow chart leaves this label out. */
  isMinor?: boolean;
}

/** A thin line across the plot at one tick. */
interface GridLine {
  /** Distance from the top of the plot, for a line that lies. */
  top?: string;
  /** Distance from the side where a line of text begins, for a line that stands. */
  start?: string;
  /** Whether this is the line that bars and areas stand on. */
  isBaseline: boolean;
}

/** All that is drawn around and in the plot. */
interface FigureParts {
  /** The labels beside the plot. */
  yLabels: AxisLabel[];
  /** The labels below the plot. */
  xLabels: AxisLabel[];
  /** The lines behind the plot. */
  gridLines: GridLine[];
  /** The drawing itself, between the axes. */
  plot: JSX.Element;
}

/** Draws the frame of an upright chart: values beside the plot, x values below it. */
export function renderFrame(
  props: CartesianChartProps,
  p: Prepared,
  kind: string,
  plot: JSX.Element,
  xOf: (i: number) => number,
): JSX.Element {
  const major = labelIndices(p.rows.length, LABELS.narrow);
  return renderFigure(props, p, kind as ChartVariants["kind"], {
    yLabels: p.ticks.map((tick) => ({ top: pct(p.y(tick)), label: p.format(tick) })),
    gridLines: p.ticks.map((tick) => ({ top: pct(p.y(tick)), isBaseline: isBaseline(p, tick) })),
    xLabels: labelIndices(p.rows.length, LABELS.wide).map((i) => ({
      left: pct(xOf(i)),
      label: p.rows[i]!.label,
      isMinor: !major.includes(i),
    })),
    plot,
  });
}

/** Tells whether the line at a tick is the ground of the chart: zero, or the lowest value. */
export const isBaseline = (p: Prepared, tick: number): boolean => tick === 0 || tick === p.min;

/** Draws the figure with its legend, axes, grid and plot, whichever way the values run. */
export function renderFigure(
  props: CartesianChartProps & Pick<BarChartProps, "orientation" | "categoryWidth">,
  p: Prepared,
  kind: ChartVariants["kind"],
  { yLabels, xLabels, gridLines, plot }: FigureParts,
): JSX.Element {
  const { hasLegend, hasGrid, hasXAxis, hasYAxis } = visiblePartsOf(props, kind);
  const isHorizontal = kind === "bar" && props.orientation === "horizontal";
  const height = props.height ?? HEIGHTS[kind === "sparkline" ? "sparkline" : "chart"];
  return (
    <figure
      class={chartVariants({ kind, orientation: isHorizontal ? "horizontal" : undefined }).base({
        class: props.class,
      })}
      data-slot="chart"
      data-orientation={isHorizontal ? "horizontal" : undefined}
      data-hide-y-axis={hasYAxis ? undefined : ""}
      style={{
        "--chart-height": `${height}px`,
        "--chart-y-axis-width": isHorizontal ? (props.categoryWidth ?? "6rem") : undefined,
      }}
      {...attributesOf(props)}
    >
      {hasLegend ? renderLegend(p) : null}
      <div class={SLOTS.frame()}>
        {hasYAxis ? (
          <div class={SLOTS.yAxis()} aria-hidden="true">
            {yLabels.map((it) => (
              <span class={SLOTS.yLabel()} style={{ top: it.top }}>
                {it.label}
              </span>
            ))}
          </div>
        ) : null}
        <div class={SLOTS.plot()} data-slot="chart-plot">
          {hasGrid ? (
            <div class={SLOTS.grid()} aria-hidden="true">
              {gridLines.map((line) => (
                <span
                  class={SLOTS.gridLine()}
                  style={{ top: line.top, "inset-inline-start": line.start }}
                  data-baseline={line.isBaseline ? "" : undefined}
                />
              ))}
            </div>
          ) : null}
          {plot}
        </div>
        {hasXAxis ? (
          <div class={SLOTS.xAxis()} aria-hidden="true">
            {xLabels.map((it) => (
              <span
                class={SLOTS.xLabel()}
                style={{ left: it.left, "inset-inline-start": it.start }}
                data-minor={it.isMinor ? "" : undefined}
              >
                {it.label}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </figure>
  );
}

/** Draws the names of the series with their colors. */
function renderLegend(p: Prepared): JSX.Element {
  return (
    <ul class={SLOTS.legend()} data-slot="chart-legend">
      {p.labels.map((label, i) => (
        <li class={SLOTS.legendItem()}>
          <span class={SLOTS.swatch()} style={{ "--chart-color": p.colors[i] }} />
          {label}
        </li>
      ))}
    </ul>
  );
}

/** Which things around the plot are drawn. */
interface VisibleParts {
  /** Whether the names of the series stand above the plot. */
  hasLegend: boolean;
  /** Whether a line goes through the plot at each tick. */
  hasGrid: boolean;
  /** Whether there are labels below the plot. */
  hasXAxis: boolean;
  /** Whether there are labels beside the plot. */
  hasYAxis: boolean;
}

/** Works out what stands around the plot. A sparkline has nothing, whatever its props say. */
function visiblePartsOf(props: CartesianChartProps, kind: ChartVariants["kind"]): VisibleParts {
  if (kind === "sparkline") return { hasLegend: false, hasGrid: false, hasXAxis: false, hasYAxis: false };
  return {
    hasLegend: props.showLegend ?? props.series.length > 1,
    hasGrid: props.showGrid !== false,
    hasXAxis: props.showXAxis !== false,
    hasYAxis: props.showYAxis !== false,
  };
}

/** Picks what an app wrote for the `<figure>` itself, such as `id` or `aria-label`. */
function attributesOf(props: object): Record<string, unknown> {
  const attributes: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(props)) if (!OPTIONS.has(name)) attributes[name] = value;
  return attributes;
}
