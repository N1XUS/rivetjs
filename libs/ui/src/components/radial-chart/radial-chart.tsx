import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chartVariants } from "../../../styles/src/components/chart/index.ts";
import { radialChartVariants } from "../../../styles/src/components/radial-chart/index.ts";
import { colorOf, defaultFormat, pct, renderTooltip } from "../chart/chart.tsx";
import type { ChartPoint } from "../chart/chart.tsx";
import { polar, sectorPath } from "../chart/polar-math.ts";

const SLOTS = chartVariants();
const RADIAL = radialChartVariants();

/** Width and height of the chart in px when the app gives none. */
const SIZE = 240;
/** Half of the drawing, which is 100 by 100: the largest radius a ring can have. */
const HALF = 50;
/** Share of its band that a ring fills when the app gives no `barSize`. The rest is the gap to the next one. */
const RING_FILL = 0.78;
/** From here to the right a tooltip opens to the left, where it has more room. */
const TOOLTIP_TURNS_AT = 55;

/** One value of a radial chart, drawn as a ring. */
interface RadialDatum {
  /** Tells the values apart in a tooltip of yours. @default the label */
  key?: string;
  /** Name in the tooltip, the legend and for screen readers. */
  label: string;
  /** Length of the ring, as a part of `maxValue`. */
  value: number;
  /** Any CSS colour (default: the palette `var(--chart-N)`). */
  color?: string;
}

/** What a radial chart takes: its values, the shape of the rings and what stands in the middle. */
interface RadialChartProps extends Omit<JSX.IntrinsicElements["figure"], "children" | "class"> {
  /** The values, one ring for each, from the outside in. */
  data: RadialDatum[];
  /** Width and height of the chart in px. @default 240 */
  size?: number;
  /** Ring thickness in px (default: the free band split between the rings). */
  barSize?: number;
  /** Inner radius as a share of the radius. @default 0.3 */
  innerRadius?: number;
  /** Outer radius as a share of the radius. @default 0.8 */
  outerRadius?: number;
  /** Start angle in degrees (counter-clockwise from 3 o'clock). @default 90 */
  startAngle?: number;
  /** Angle in degrees where a full ring ends. @default -270 */
  endAngle?: number;
  /** Value of a full sweep. @default 100 */
  maxValue?: number;
  /** Background track behind each ring. @default true */
  showTrack?: boolean;
  /** Shows the names and values below the rings. @default false */
  showLegend?: boolean;
  /** Shows the value of a ring on hover and focus. @default true */
  showTooltip?: boolean;
  /** Formats the values of tooltips and legend. Default: `Intl.NumberFormat("en-US")`. */
  valueFormatter?: (value: number) => string;
  /** Custom tooltip content per ring (a `ChartTooltip`). */
  tooltip?: (point: ChartPoint) => JSX.Element;
  /** Content in the middle of the rings, above `centerLabel`. */
  children?: JSX.Element | string;
  /** Small text below the content in the middle. */
  centerLabel?: string;
  /** Accessible name of the figure. @default all names with their values */
  "aria-label"?: string;
  /** Added to our classes on the figure, and wins over them. */
  class?: string;
}

/** Radial chart: one ring per value, each as long as its share. Good for goals and gauges. */
const RadialChart = (props: RadialChartProps): JSX.Element => {
  const {
    data,
    size,
    barSize,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    maxValue,
    showTrack,
    showLegend,
    showTooltip,
    valueFormatter,
    tooltip,
    children,
    centerLabel,
    class: className,
    ...rest
  } = props;
  const shape = { size, barSize, innerRadius, outerRadius, startAngle, endAngle, maxValue };
  const rings = ringsOf(data, shape, valueFormatter ?? defaultFormat, tooltip);
  return (
    <figure
      class={chartVariants({ kind: "radial" }).base({ class: RADIAL.base({ class: className }) })}
      data-slot="chart"
      style={{ "--chart-polar-size": `${size ?? SIZE}px` }}
      aria-label={props["aria-label"] ?? rings.map((ring) => ring.name).join(", ")}
      {...rest}
    >
      <div class={SLOTS.polar()} data-slot="chart-plot">
        {showTrack === false ? null : (
          <svg class={SLOTS.polarSvg()} viewBox="0 0 100 100" aria-hidden="true">
            {rings.map((ring) => (
              <path class={RADIAL.track()} d={ring.track} />
            ))}
          </svg>
        )}
        {rings.map((ring) => (
          <div
            class={SLOTS.sector()}
            data-slot="chart-slot"
            role="group"
            tabIndex={showTooltip === false ? undefined : 0}
            aria-label={ring.name}
          >
            <svg class={SLOTS.polarSvg()} viewBox="0 0 100 100" aria-hidden="true">
              {ring.bar ? (
                <path class={SLOTS.sectorPath()} d={ring.bar} style={{ "--chart-color": ring.color }} />
              ) : null}
            </svg>
            {showTooltip === false ? null : (
              <span
                class={SLOTS.anchor()}
                data-side={ring.anchor.side}
                style={{ left: ring.anchor.left, top: ring.anchor.top }}
              >
                {renderTooltip(ring.label, [ring], "0px", ring.custom)}
              </span>
            )}
          </div>
        ))}
        {children != null || centerLabel ? (
          <div class={SLOTS.polarCenter()}>
            {children != null ? <span class={SLOTS.donutValue()}>{children}</span> : null}
            {centerLabel ? <span>{centerLabel}</span> : null}
          </div>
        ) : null}
      </div>
      {showLegend ? (
        <ul class={SLOTS.legend()} data-slot="chart-legend">
          {rings.map((ring) => (
            <li class={SLOTS.legendItem()}>
              <span class={SLOTS.swatch()} style={{ "--chart-color": ring.color }} />
              {ring.label}
              <span class={SLOTS.legendValue()}>{ring.value}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </figure>
  );
};

/** One ring, ready to be drawn. */
interface DrawnRing {
  /** Name of the value in the tooltip and the legend. */
  label: string;
  /** The value, formatted for people. */
  value: string;
  /** CSS color of the ring and its swatch. */
  color: string;
  /** Name and value in one line, for screen readers. */
  name: string;
  /** Path of the pale track behind the ring. */
  track: string;
  /** Path of the ring itself, empty when there is nothing to draw. */
  bar: string;
  /** End of the ring, where its tooltip opens to the side with more room. */
  anchor: {
    /** Distance from the left edge of the plot. */
    left: string;
    /** Distance from the top edge of the plot. */
    top: string;
    /** Edge of the tooltip that stands at the point. */
    side: "start" | "end";
  };
  /** Tooltip of the app, in place of ours. */
  custom: JSX.Element | undefined;
}

/** The props that shape the rings. */
type RingShape = Pick<
  RadialChartProps,
  "size" | "barSize" | "innerRadius" | "outerRadius" | "startAngle" | "endAngle" | "maxValue"
>;

/** Draws the values as rings inside each other, the first one outside. */
function ringsOf(
  data: RadialDatum[],
  shape: RingShape,
  format: (value: number) => string,
  tooltip: RadialChartProps["tooltip"],
): DrawnRing[] {
  const start = shape.startAngle ?? 90;
  const end = shape.endAngle ?? -270;
  const max = shape.maxValue ?? 100;
  const outerEdge = (shape.outerRadius ?? 0.8) * HALF;
  const innerEdge = (shape.innerRadius ?? 0.3) * HALF;
  const band = (outerEdge - innerEdge) / Math.max(1, data.length);
  const thickness = thicknessOf(band, shape);
  return data.map((datum, i) => {
    const middle = outerEdge - band * i - band / 2;
    const outer = middle + thickness / 2;
    const inner = middle - thickness / 2;
    const share = Math.max(0, Math.min(1, datum.value / (max || 1)));
    const reached = start + (end - start) * share;
    const tip = polar(middle, reached);
    const { label } = datum;
    const value = format(datum.value);
    const color = colorOf(datum, i);
    return {
      label,
      value,
      color,
      name: `${label}: ${value}`,
      track: sectorPath(outer, inner, start, end),
      bar: share > 0 ? sectorPath(outer, inner, start, reached) : "",
      anchor: { left: pct(tip.x), top: pct(tip.y), side: tip.x > TOOLTIP_TURNS_AT ? "start" : "end" },
      custom: tooltip?.({
        index: i,
        label,
        items: [{ key: datum.key ?? label, name: label, value: datum.value, formatted: value, color }],
      }),
    };
  });
}

/** Thickness of a ring in the drawing: the wanted one in px as far as its band has room, else most of the band. */
function thicknessOf(band: number, { barSize, size }: RingShape): number {
  if (barSize == null) return band * RING_FILL;
  return Math.min(band, (barSize * 100) / (size ?? SIZE));
}

export { RadialChart };
export type { RadialChartProps, RadialDatum };
