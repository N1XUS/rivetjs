import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chartVariants } from "../../../styles/src/components/chart/index.ts";
import { radarChartVariants } from "../../../styles/src/components/radar-chart/index.ts";
import { colorOf, renderTooltip } from "../chart/chart.tsx";
import type { ChartDatum, ChartPoint, ChartSeries } from "../chart/chart.tsx";

import { layoutRadar } from "./radar-layout.ts";

const SLOTS = chartVariants();
const RADAR = radarChartVariants();

/** One series of a radar chart: a key of the data and how its shape looks. */
interface RadarSeries extends ChartSeries {
  /** Gives the inside of the shape a color. @default true */
  fill?: boolean;
  /** Draws a line around the shape. @default true */
  stroke?: boolean;
  /** Draws a dot at each value of the series. @default false */
  dots?: boolean;
}

/** What a radar chart takes: its data, the series and what is drawn around them. */
interface RadarChartProps extends Omit<JSX.IntrinsicElements["figure"], "children" | "class"> {
  /** The categories with their values, one spoke for each, clockwise from the top. */
  data: ChartDatum[];
  /** Key of the category (spoke label) in each datum. */
  index: string;
  /** Which keys of the data are drawn, and how. */
  series: RadarSeries[];
  /** Width and height of the chart in px. @default 280 */
  size?: number;
  /** Upper bound of the radius (default: from the data, rounded up to a nice tick). */
  maxValue?: number;
  /** Shape of the rings: with a corner on each spoke, or round. @default "polygon" */
  gridType?: "polygon" | "circle";
  /** Shows the rings and spokes behind the shapes. @default true */
  showGrid?: boolean;
  /** Tick labels along the first spoke. @default false */
  showRadiusAxis?: boolean;
  /** Category labels around the chart. @default true */
  showAngleAxis?: boolean;
  /** Shows the names of the series above the chart. @default with more than one series */
  showLegend?: boolean;
  /** Shows the values of a category on hover and focus. @default true */
  showTooltip?: boolean;
  /** Formats the values of ticks and tooltips. Default: `Intl.NumberFormat("en-US")`. */
  valueFormatter?: (value: number) => string;
  /** Custom tooltip content per category (a `ChartTooltip`). */
  tooltip?: (point: ChartPoint) => JSX.Element;
  /** Accessible name of the figure. @default all categories with their values */
  "aria-label"?: string;
  /** Added to our classes on the figure, and wins over them. */
  class?: string;
}

/** Radar chart: compares several measures at once, each on a spoke of its own. */
const RadarChart = (props: RadarChartProps): JSX.Element => {
  const {
    data,
    index,
    series,
    size,
    maxValue,
    gridType,
    showGrid,
    showRadiusAxis,
    showAngleAxis,
    showLegend,
    showTooltip,
    valueFormatter,
    tooltip,
    class: className,
    ...rest
  } = props;
  const { rings, spokes, shapes, wedges, ticks } = layoutRadar({
    data,
    index,
    series,
    maxValue,
    gridType,
    valueFormatter,
    tooltip,
  });
  const hasLegend = series.length > 0 && (showLegend ?? series.length > 1);
  return (
    <figure
      class={chartVariants({ kind: "radar" }).base({ class: RADAR.base({ class: className }) })}
      data-slot="chart"
      style={{ "--chart-polar-size": `${size ?? 280}px` }}
      aria-label={props["aria-label"] ?? wedges.map((wedge) => wedge.name).join("; ")}
      {...rest}
    >
      {hasLegend ? (
        <ul class={SLOTS.legend()} data-slot="chart-legend">
          {series.map((s, i) => (
            <li class={SLOTS.legendItem()}>
              <span class={SLOTS.swatch()} style={{ "--chart-color": colorOf(s, i) }} />
              {s.label ?? s.key}
            </li>
          ))}
        </ul>
      ) : null}
      <div class={SLOTS.polar()} data-slot="chart-plot">
        <svg class={SLOTS.polarSvg()} viewBox="0 0 100 100" aria-hidden="true">
          {showGrid === false ? null : (
            <g class={SLOTS.polarGrid()}>
              {rings.map((d) => (
                <path d={d} vector-effect="non-scaling-stroke" />
              ))}
              {spokes.map((d) => (
                <path d={d} vector-effect="non-scaling-stroke" />
              ))}
            </g>
          )}
          {shapes.map((shape) => (
            <g style={{ "--chart-color": shape.color }}>
              <path
                class={RADAR.shape()}
                d={shape.path}
                data-fill={shape.isFilled ? "" : undefined}
                data-stroke={shape.isOutlined ? "" : undefined}
                vector-effect="non-scaling-stroke"
              />
              {shape.dots.map((dot) => (
                <circle class={RADAR.vertex()} cx={dot.x.toFixed(2)} cy={dot.y.toFixed(2)} r="1.4" />
              ))}
            </g>
          ))}
        </svg>
        {showTooltip === false
          ? null
          : wedges.map((wedge) => (
              <div
                class={SLOTS.sector()}
                data-slot="chart-slot"
                role="group"
                tabIndex={0}
                aria-label={wedge.name}
              >
                <svg class={SLOTS.polarSvg()} viewBox="0 0 100 100" aria-hidden="true">
                  <path class={RADAR.hit()} d={wedge.path} />
                </svg>
                {wedge.dots.map((dot) => (
                  <span
                    class={SLOTS.dot()}
                    style={{ left: dot.left, top: dot.top, "--chart-color": dot.color }}
                  />
                ))}
                <span
                  class={SLOTS.anchor()}
                  data-side={wedge.anchor.side}
                  style={{ left: wedge.anchor.left, top: wedge.anchor.top }}
                >
                  {renderTooltip(wedge.label, wedge.rows, "0px", wedge.custom)}
                </span>
              </div>
            ))}
        {showAngleAxis === false
          ? null
          : wedges.map(({ label, text }) => (
              <span
                class={SLOTS.polarLabel()}
                data-align={text.align}
                style={{ left: text.left, top: text.top }}
                aria-hidden="true"
              >
                {label}
              </span>
            ))}
        {showRadiusAxis
          ? ticks.map((tick) => (
              <span class={RADAR.tick()} style={{ left: tick.left, top: tick.top }} aria-hidden="true">
                {tick.label}
              </span>
            ))
          : null}
      </div>
    </figure>
  );
};

export { RadarChart };
export type { RadarChartProps, RadarSeries };
