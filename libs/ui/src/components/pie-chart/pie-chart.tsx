import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chartVariants } from "../../../styles/src/components/chart/index.ts";
import { pieChartVariants } from "../../../styles/src/components/pie-chart/index.ts";
import { defaultFormat, renderTooltip } from "../chart/chart.tsx";
import type { ChartPoint } from "../chart/chart.tsx";

import { layoutPie } from "./pie-layout.ts";

const SLOTS = chartVariants();
const PIE = pieChartVariants();

/** One slice of the pie, or of a ring. */
interface PieSegment {
  /** Tells the slices apart in a tooltip of yours. @default the label */
  key?: string;
  /** Name in the legend, the tooltip and for screen readers. */
  label: string;
  /** Size of the slice, in any unit: the pie shows shares. */
  value: number;
  /** Any CSS colour (default: the palette `var(--chart-N)`). */
  color?: string;
}

/** One ring of a donut that has several inside each other. */
interface PieRing {
  /** The slices of the ring, clockwise from the top. */
  data: PieSegment[];
  /** Name of the ring, the title of its tooltips. */
  label?: string;
}

/** What a pie chart takes: its slices, the shape of the pie and what stands around it. */
interface PieChartProps extends Omit<JSX.IntrinsicElements["figure"], "children" | "class"> {
  /** The slices of a chart with one ring (or use `rings`). */
  data?: PieSegment[];
  /** Nested donut: rings from the outside in, sharing the radius between `innerRadius` and the edge. */
  rings?: PieRing[];
  /** Width and height of the chart in px. @default 200 */
  size?: number;
  /** Hole radius as a share of the radius (0 = pie). @default 0 */
  innerRadius?: number;
  /** Gap between sectors in degrees. @default 0 */
  paddingAngle?: number;
  /** Start angle in degrees (counter-clockwise from 3 o'clock). @default 90 */
  startAngle?: number;
  /** Angle in degrees where the last slice ends. @default -270 */
  endAngle?: number;
  /** Writes the share, value or name of each slice around the pie. @default false */
  labels?: false | "percent" | "value" | "name";
  /** Legend below the pie: names only, with value and share, or none. @default "simple" */
  legend?: "simple" | "breakdown" | "none";
  /** Formats the values and the total. Default: `Intl.NumberFormat("en-US")`. */
  valueFormatter?: (value: number) => string;
  /** Custom tooltip content per segment (a `ChartTooltip`). */
  tooltip?: (point: ChartPoint) => JSX.Element;
  /** Shows the value of a slice on hover and focus. @default true */
  showTooltip?: boolean;
  /** Content in the middle of a donut, above `centerLabel`. @default the total */
  children?: JSX.Element | string;
  /** Small text below the content in the middle. */
  centerLabel?: string;
  /** Accessible name of the figure. @default all slices with their values and shares */
  "aria-label"?: string;
  /** Added to our classes on the figure, and wins over them. */
  class?: string;
}

/** Pie chart: a circle cut into shares. With a hole it is a donut, with several `rings` a nested one. */
const PieChart = (props: PieChartProps): JSX.Element => {
  const {
    data,
    rings,
    size,
    innerRadius,
    paddingAngle,
    startAngle,
    endAngle,
    labels,
    legend,
    valueFormatter,
    tooltip,
    showTooltip,
    children,
    centerLabel,
    class: className,
    ...rest
  } = props;
  const pie = layoutPie({
    data,
    rings,
    innerRadius,
    paddingAngle,
    startAngle,
    endAngle,
    labels,
    valueFormatter,
    tooltip,
    showTooltip,
  });
  const format = valueFormatter ?? defaultFormat;
  const outside = pie.segments.flatMap((segment) => segment.outside ?? []);
  return (
    <figure
      class={chartVariants({ kind: "pie" }).base({ class: PIE.base({ class: className }) })}
      data-slot="chart"
      style={{ "--chart-polar-size": `${size ?? 200}px` }}
      aria-label={props["aria-label"] ?? pie.segments.map((segment) => segment.name).join(", ")}
      {...rest}
    >
      <div class={SLOTS.polar()} data-slot="chart-plot">
        {labels ? (
          <svg class={SLOTS.polarSvg()} viewBox="0 0 100 100" aria-hidden="true">
            {outside.map((label) => (
              <path class={PIE.leader()} d={label.leader} vector-effect="non-scaling-stroke" />
            ))}
          </svg>
        ) : null}
        {pie.segments.map((segment) => (
          <div
            class={SLOTS.sector()}
            data-slot="chart-slot"
            role="group"
            tabIndex={showTooltip === false ? undefined : 0}
            aria-label={segment.name}
          >
            <svg class={SLOTS.polarSvg()} viewBox="0 0 100 100" aria-hidden="true">
              <path class={SLOTS.sectorPath()} d={segment.path} style={{ "--chart-color": segment.color }} />
            </svg>
            {showTooltip === false ? null : (
              <span
                class={SLOTS.anchor()}
                data-side={segment.anchor.side}
                style={{ left: segment.anchor.left, top: segment.anchor.top }}
              >
                {renderTooltip(segment.title, [segment], "0px", segment.custom)}
              </span>
            )}
          </div>
        ))}
        {outside.map((label) => (
          <span
            class={SLOTS.polarLabel()}
            data-align={label.align}
            style={{ left: label.left, top: label.top }}
            aria-hidden="true"
          >
            {label.text}
          </span>
        ))}
        {pie.hasHole && (children != null || centerLabel) ? (
          <div class={SLOTS.polarCenter()}>
            <span class={SLOTS.donutValue()}>{children ?? format(pie.total)}</span>
            {centerLabel ? <span>{centerLabel}</span> : null}
          </div>
        ) : null}
      </div>
      {legend === "none" ? null : (
        <ul class={SLOTS.legend()} data-slot="chart-legend" data-legend={legend ?? "simple"}>
          {pie.legend.map((segment) => (
            <li class={SLOTS.legendItem()}>
              <span class={SLOTS.swatch()} style={{ "--chart-color": segment.color }} />
              {segment.label}
              {legend === "breakdown" ? (
                <span class={SLOTS.legendValue()}>
                  {segment.value} · {segment.share}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
};

export { PieChart };
export type { PieChartProps, PieRing, PieSegment };
