import { createId } from "@rivetjs/cdk/id";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chartVariants } from "../../../styles/src/components/chart/index.ts";
import { linearPath, monotonePath } from "./chart-math.ts";
import { renderFrame } from "./figure.tsx";
import { linePaths, stackedPaths } from "./line-paths.ts";
import type { DrawnLine, LineOptions } from "./line-paths.ts";
import { renderLines } from "./lines.tsx";
import { pointPlaces } from "./place.ts";
import { prepare } from "./prepare.ts";
import type { Prepared } from "./prepare.ts";
import { dotsOf, stripOf } from "./strips.ts";
import { renderTooltip } from "./tooltip.tsx";
import type { AreaChartProps, LineChartProps, SparklineProps } from "./types.ts";

const SLOTS = chartVariants();

/** Area chart: filled monotone areas (optionally stacked) with a CSS tooltip per index. */
export const AreaChart = (props: AreaChartProps): JSX.Element => Cartesian({ ...props, kind: "area" });

/** Line chart: monotone lines with a CSS tooltip per index. */
export const LineChart = (props: LineChartProps): JSX.Element => Cartesian({ ...props, kind: "line" });

/** Sparkline: a small area chart without axes, grid, legend or tooltip (KPI cards). */
export const Sparkline = (props: SparklineProps): JSX.Element => {
  const p = prepare(props, false);
  const xOf = pointPlaces(p.rows.length);
  const id = createId();
  const options: LineOptions = {
    xOf,
    curve: monotonePath,
    baseline: 100,
    connectsGaps: props.connectNulls === true,
    isFilled: true,
  };
  const lines = props.series.map((_, i) => ({
    ...linePaths(p, i, options),
    color: p.colors[i]!,
    gradient: `${id}-g${i}`,
    dashed: false,
  }));
  return renderFrame({ ...props, showTooltip: false }, p, "sparkline", renderLines(lines, true), xOf);
};

/** What both kinds of chart take: the props of an area chart, and which one it is. */
interface CartesianProps extends AreaChartProps {
  /** Whether the area below the lines is filled. */
  kind: "area" | "line";
}

/** Draws lines over an x axis, with a strip per x value that shows the tooltip. */
function Cartesian(props: CartesianProps): JSX.Element {
  const isStacked = props.kind === "area" && props.stacked === true;
  const p = prepare(props, isStacked);
  const xOf = pointPlaces(p.rows.length);
  const lines = linesOf(props, p, isStacked);
  const dots = props.showDots ? dotsOf(p, isStacked) : [];
  const strips = p.rows.map((_, i) => stripOf(p, i, isStacked, props.tooltip));
  return renderFrame(
    props,
    p,
    props.kind,
    <>
      {renderLines(lines, props.kind === "area")}
      {dots.length ? (
        <div class={SLOTS.points()} aria-hidden="true">
          {dots.map((dot) => (
            <span
              class={SLOTS.point()}
              style={{ left: dot.left, top: dot.top, "--chart-color": dot.color }}
            />
          ))}
        </div>
      ) : null}
      {props.showTooltip === false ? null : (
        <div class={SLOTS.slots()}>
          {strips.map((strip) => (
            <div
              class={SLOTS.slot()}
              data-slot="chart-slot"
              data-side={strip.side}
              role="group"
              tabIndex={0}
              aria-label={strip.name}
              style={{ left: strip.left, width: strip.width, "--chart-x": strip.x }}
            >
              <span class={SLOTS.guide()} style={{ "inset-inline-start": strip.inner }} />
              {strip.dots.map((dot) => (
                <span
                  class={SLOTS.dot()}
                  style={{ top: dot.top, "inset-inline-start": strip.inner, "--chart-color": dot.color }}
                />
              ))}
              {renderTooltip(strip.title, strip.rows, strip.inner, strip.custom)}
            </div>
          ))}
        </div>
      )}
    </>,
    xOf,
  );
}

/** Works out the paths of all series, each by itself or on top of the ones before. */
function linesOf(props: CartesianProps, p: Prepared, isStacked: boolean): DrawnLine[] {
  const id = createId();
  const options: LineOptions = {
    xOf: pointPlaces(p.rows.length),
    curve: props.curve === "linear" ? linearPath : monotonePath,
    baseline: p.y(Math.max(p.min, 0)),
    connectsGaps: props.connectNulls === true,
    isFilled: props.kind === "area",
  };
  const pathsOf = isStacked ? stackedPaths : linePaths;
  return props.series.map((series, i) => ({
    ...pathsOf(p, i, options),
    color: p.colors[i]!,
    gradient: `${id}-g${i}`,
    dashed: series.dashed === true,
  }));
}
