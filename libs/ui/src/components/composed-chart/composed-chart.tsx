import { createId } from "@rivetjs/cdk/id";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chartVariants } from "../../../styles/src/components/chart/index.ts";
import { composedChartVariants } from "../../../styles/src/components/composed-chart/index.ts";
import {
  colorOf,
  defaultFormat,
  pct,
  renderFrame,
  renderTooltip,
  sideOf,
  STOP_BOTTOM,
  STOP_TOP,
} from "../chart/chart.tsx";
import type { CartesianChartProps, ChartPoint, ChartSeries, Prepared } from "../chart/chart.tsx";
import { areaPath, extent, linearPath, monotonePath, niceTicks, numeric } from "../chart/chart-math.ts";

const SLOTS = chartVariants();
const COMPOSED = composedChartVariants();

/** One series of the data and how it is drawn. */
interface ComposedSeries extends ChartSeries {
  /** Draws the series as bars, as a line, or as a line with a filled area below it. */
  type: "bar" | "line" | "area";
}

/** Props of the chart that draws several kinds of series together. */
interface ComposedChartProps extends Omit<CartesianChartProps, "series"> {
  /** Which keys of the data are drawn, each as bars, a line or an area. Read once. */
  series: ComposedSeries[];
  /** Puts the bars of one category on top of each other. Lines and areas stay as they are. @default false */
  stacked?: boolean;
  /**
   * Curved without false peaks (`monotone`), or straight from point to point (`linear`). @default "monotone"
   */
  curve?: "monotone" | "linear";
}

/** Bars, lines and areas on the same axes, for example sales as bars and the target as a line. */
const ComposedChart = (props: ComposedChartProps): JSX.Element => {
  const format = props.valueFormatter ?? defaultFormat;
  const indexFormat = props.indexFormatter ?? ((v: string | number) => String(v));
  const series = props.series;
  const colors = series.map(colorOf);
  const isBar = series.map((s) => s.type === "bar");
  const stacked = props.stacked === true;
  const rows = props.data.map((d) => {
    // A missing value counts as 0, so that every series has one point per category.
    const values = series.map((s) => numeric(d[s.key]) ?? 0);
    let acc = 0;
    const sums = values.map((v, i) => (isBar[i] ? (acc += v) : v));
    return { label: indexFormat(d[props.index] ?? ""), values, sums };
  });
  /** Every height the axis has to hold: the sums where bars are stacked, else the values. */
  function* all() {
    for (const r of rows)
      for (let i = 0; i < r.values.length; i++) yield stacked && isBar[i] ? r.sums[i]! : r.values[i]!;
  }
  const [lo, top] = extent(all(), props.minValue ?? 0);
  const hi = props.maxValue ?? Math.max(top, lo + 1);
  const ticks = niceTicks(lo, hi, 4);
  const min = ticks[0]!;
  const max = props.maxValue ?? ticks[ticks.length - 1]!;
  /** The place of a value from the top of the chart, in percent. */
  const y = (v: number) => 100 - ((v - min) / (max - min || 1)) * 100;
  const p: Prepared = {
    rows,
    ticks: ticks.filter((t) => t <= max),
    min,
    max,
    y,
    format,
    colors,
    labels: series.map((s) => s.label ?? s.key),
    keys: series.map((s) => s.key),
  };
  const n = rows.length;
  /** The middle of a category from the start of the chart, in percent. */
  const xOf = (i: number) => ((i + 0.5) / Math.max(1, n)) * 100;
  const base = y(Math.max(min, 0));
  const id = createId();
  const curve = props.curve === "linear" ? linearPath : monotonePath;
  const bars = rows.map((r) =>
    r.values
      .map((v, si) => ({ si, v }))
      .filter((b) => isBar[b.si])
      .map((b) => ({
        height: pct(stacked ? (b.v / (max - min || 1)) * 100 : base - y(b.v)),
        color: colors[b.si]!,
      })),
  );
  const paths = series
    .map((s, si) => ({ s, si }))
    .filter(({ s }) => s.type !== "bar")
    .map(({ s, si }) => {
      const points = rows.map((r, i) => ({ x: xOf(i), y: y(r.values[si]!) }));
      const line = curve(points);
      return {
        line,
        area: s.type === "area" ? areaPath(line, points, base) : "",
        color: colors[si]!,
        dashed: s.dashed === true,
        gradient: `${id}-g${si}`,
      };
    });
  const step = 100 / Math.max(1, n);
  const slots = rows.map((r, i) => {
    const point: ChartPoint = {
      index: i,
      label: r.label,
      items: series.map((s, si) => ({
        key: s.key,
        name: p.labels[si]!,
        value: r.values[si]!,
        formatted: format(r.values[si]!),
        color: colors[si]!,
      })),
    };
    return {
      left: pct(i * step),
      width: pct(step),
      x: Math.round(xOf(i)),
      side: sideOf(xOf(i)),
      label: `${r.label}: ${r.values.map((v, si) => `${p.labels[si]} ${format(v)}`).join(", ")}`,
      dots: r.values
        .map((v, si) => (isBar[si] ? null : { top: pct(y(v)), color: colors[si]! }))
        .filter((d) => d != null),
      tip: renderTooltip(
        r.label,
        r.values.map((v, si) => ({ label: p.labels[si]!, value: format(v), color: colors[si]! })),
        "50%",
        props.tooltip?.(point),
      ),
    };
  });
  const { stacked: _st, curve: _cu, ...frameProps } = props;
  return renderFrame(
    { ...(frameProps as CartesianChartProps), class: COMPOSED.base({ class: props.class }) },
    p,
    "composed",
    <>
      <div class={SLOTS.bars()} aria-hidden="true">
        {bars.map((group) => (
          <div class={SLOTS.barGroup()}>
            {stacked ? (
              <div class={SLOTS.barStack()}>
                {group.map((bar) => (
                  <span class={SLOTS.bar()} style={{ height: bar.height, "--chart-color": bar.color }} />
                ))}
              </div>
            ) : (
              group.map((bar) => (
                <span class={SLOTS.bar()} style={{ height: bar.height, "--chart-color": bar.color }} />
              ))
            )}
          </div>
        ))}
      </div>
      <svg class={SLOTS.svg()} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          {paths.map((path) =>
            path.area ? (
              <linearGradient id={path.gradient} x1="0" y1="0" x2="0" y2="1" style={{ color: path.color }}>
                <stop {...STOP_TOP} />
                <stop {...STOP_BOTTOM} />
              </linearGradient>
            ) : null,
          )}
        </defs>
        {paths.map((path) => (
          <g style={{ "--chart-color": path.color }}>
            {path.area ? <path class={SLOTS.area()} d={path.area} fill={`url(#${path.gradient})`} /> : null}
            <path
              class={SLOTS.line()}
              d={path.line}
              data-dashed={path.dashed ? "" : undefined}
              vector-effect="non-scaling-stroke"
            />
          </g>
        ))}
      </svg>
      {props.showTooltip === false ? null : (
        <div class={SLOTS.slots()}>
          {slots.map((slot) => (
            <div
              class={`${SLOTS.slot()} ${COMPOSED.slot()}`}
              data-slot="chart-slot"
              data-side={slot.side}
              role="group"
              tabIndex={0}
              aria-label={slot.label}
              style={{ left: slot.left, width: slot.width, "--chart-x": slot.x }}
            >
              <span class={SLOTS.guide()} style={{ "inset-inline-start": "50%" }} />
              {slot.dots.map((dot) => (
                <span
                  class={SLOTS.dot()}
                  style={{ top: dot.top, "inset-inline-start": "50%", "--chart-color": dot.color }}
                />
              ))}
              {slot.tip}
            </div>
          ))}
        </div>
      )}
    </>,
    xOf,
  );
};

export { ComposedChart };
export type { ComposedChartProps, ComposedSeries };
