import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chartVariants } from "../../../styles/src/components/chart/index.ts";
import { colorOf, defaultFormat } from "./prepare.ts";

const SLOTS = chartVariants();

/** Radius of the ring, in a drawing of 100 by 100. */
const RADIUS = 40;
const LENGTH = 2 * Math.PI * RADIUS;
/** Room between two segments, along the ring. */
const GAP = 1.2;

/** One part of the whole that a donut shows. */
export interface DonutSegment {
  /** Tells the segments apart, any text of yours. */
  key: string;
  /** Name in the legend and for screen readers. */
  label: string;
  /** Size of the part, in any unit: the donut shows shares. */
  value: number;
  /** Any CSS color for this part. @default the palette `var(--chart-N)` */
  color?: string;
}

/** What a donut chart takes: its parts, its size and what stands in the middle. */
export interface DonutChartProps extends Omit<JSX.IntrinsicElements["figure"], "children" | "class"> {
  /** The parts of the whole, clockwise from the top. */
  data: DonutSegment[];
  /** Outer size of the ring in px. @default 160 */
  size?: number;
  /** Ring thickness in viewBox units (0…50). @default 12 */
  thickness?: number;
  /** Formats the total and the value of each part. Default: `Intl.NumberFormat("en-US")`. */
  valueFormatter?: (value: number) => string;
  /** Centre value (default: the formatted total), shown above `centerLabel`. */
  children?: JSX.Element;
  /** Small text below the value in the middle. */
  centerLabel?: string;
  /** Shows the parts with their values and shares below the ring. @default true */
  showLegend?: boolean;
  /** Accessible name of the figure. @default all parts with their values and shares */
  "aria-label"?: string;
  /** Added to our classes on the figure, and wins over them. */
  class?: string;
}

/** One part, ready to be drawn. */
interface DrawnSegment {
  /** Length of the segment and of the rest of the ring, as an SVG dash. */
  dash: string;
  /** Where on the ring the segment begins, as an SVG dash offset. */
  offset: string;
  /** CSS color of the segment and its swatch. */
  color: string;
  /** Name, value and share in one line, shown on hover. */
  title: string;
  /** Name of the part in the legend. */
  label: string;
  /** Formatted value in the legend. */
  value: string;
  /** Share of the whole in whole percent. */
  share: string;
}

/** Donut chart: a ring cut into shares, with a value in the middle and a legend. */
export const DonutChart = (props: DonutChartProps): JSX.Element => {
  const {
    data,
    size,
    thickness,
    valueFormatter,
    children,
    centerLabel,
    showLegend,
    class: className,
    ...rest
  } = props;
  const format = valueFormatter ?? defaultFormat;
  const total = data.reduce((sum, part) => sum + part.value, 0);
  const segments = segmentsOf(data, total, format);
  const stroke = String(thickness ?? 12);
  return (
    <figure
      class={chartVariants({ kind: "donut" }).base({ class: className })}
      data-slot="chart"
      style={{ "--chart-donut-size": `${size ?? 160}px` }}
      aria-label={props["aria-label"] ?? segments.map((segment) => segment.title).join(", ")}
      {...rest}
    >
      <div class={SLOTS.donut()}>
        <svg class={SLOTS.donutSvg()} viewBox="0 0 100 100" aria-hidden="true">
          <circle class={SLOTS.donutTrack()} cx="50" cy="50" r={String(RADIUS)} stroke-width={stroke} />
          {segments.map((segment) => (
            <circle
              class={SLOTS.donutSegment()}
              cx="50"
              cy="50"
              r={String(RADIUS)}
              stroke-width={stroke}
              stroke-dasharray={segment.dash}
              stroke-dashoffset={segment.offset}
              style={{ "--chart-color": segment.color }}
            >
              <title>{segment.title}</title>
            </circle>
          ))}
        </svg>
        <div class={SLOTS.donutCenter()}>
          <span class={SLOTS.donutValue()}>{children ?? format(total)}</span>
          {centerLabel ? <span>{centerLabel}</span> : null}
        </div>
      </div>
      {showLegend === false ? null : (
        <ul class={SLOTS.legend()} data-slot="chart-legend">
          {segments.map((segment) => (
            <li class={SLOTS.legendItem()}>
              <span class={SLOTS.swatch()} style={{ "--chart-color": segment.color }} />
              {segment.label}
              <span class={SLOTS.legendValue()}>
                {segment.value} · {segment.share}
              </span>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
};

/** Cuts the ring into one segment per part, each beginning where the one before ends. */
function segmentsOf(data: DonutSegment[], total: number, format: (value: number) => string): DrawnSegment[] {
  const gap = data.length > 1 ? GAP : 0;
  let start = 0;
  return data.map((part, i) => {
    // Without any value there is nothing to divide by.
    const share = total ? part.value / total : 0;
    const drawn = Math.max(0, share * LENGTH - gap);
    const value = format(part.value);
    const percent = `${Math.round(share * 100)}%`;
    const segment: DrawnSegment = {
      dash: `${drawn.toFixed(3)} ${(LENGTH - drawn).toFixed(3)}`,
      offset: (-start).toFixed(3),
      color: colorOf(part, i),
      title: `${part.label}: ${value} (${percent})`,
      label: part.label,
      value,
      share: percent,
    };
    start += share * LENGTH;
    return segment;
  });
}
