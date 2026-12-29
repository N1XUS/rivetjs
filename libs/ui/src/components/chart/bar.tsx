import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { renderBarGroups } from "./bar-groups.tsx";
import { isBaseline, renderFigure, renderFrame } from "./figure.tsx";
import { bandPlaces, pct } from "./place.ts";
import { hasValue, prepare } from "./prepare.ts";
import type { BarChartProps } from "./types.ts";

/** Bar chart: bars per category, side by side or stacked, upright or lying, with a CSS tooltip per category. */
export const BarChart = (props: BarChartProps): JSX.Element => {
  if (props.orientation === "horizontal") return horizontalBars(props);
  return verticalBars(props);
};

/** Draws bars that grow up from the zero line, categories below them. */
function verticalBars(props: BarChartProps): JSX.Element {
  const isStacked = props.stacked === true;
  const p = prepare(props, isStacked);
  const span = p.max - p.min || 1;
  const ground = p.y(Math.max(p.min, 0));
  const xOf = bandPlaces(p.rows.length);
  /** Works out how high a bar is, in percent of the plot. */
  const heightOf = (value: number): number => (isStacked ? (value / span) * 100 : ground - p.y(value));
  const plot = renderBarGroups(props, p, (i) => ({
    x: xOf(i),
    bars: p.rows[i]!.values.map((value, series) => ({
      height: hasValue(p.rows[i]!, series) ? pct(heightOf(value)) : "0%",
      color: p.colors[series]!,
    })),
  }));
  return renderFrame(props, p, "bar", plot, xOf);
}

/** Draws bars that grow from the side where a line of text begins, categories down that side and values below. */
function horizontalBars(props: BarChartProps): JSX.Element {
  const isStacked = props.stacked === true;
  const p = prepare(props, isStacked);
  const span = p.max - p.min || 1;
  /** Works out where a value lies on the axis below, in percent. */
  const placeOf = (value: number): number => ((value - p.min) / span) * 100;
  const ground = placeOf(Math.max(p.min, 0));
  const yOf = bandPlaces(p.rows.length);
  /** Works out how long a bar is, in percent of the plot. */
  const widthOf = (value: number): number =>
    isStacked ? (value / span) * 100 : Math.max(0, placeOf(value) - ground);

  const plot = renderBarGroups(props, p, (i) => {
    const row = p.rows[i]!;
    const ends = (isStacked ? row.sums : row.values).filter((_, series) => hasValue(row, series));
    const end = Math.max(ground, ...ends.map(placeOf));
    return {
      x: end,
      anchor: pct(end),
      inset: ground > 0 ? pct(ground) : undefined,
      bars: row.values.map((value, series) => ({
        width: hasValue(row, series) ? pct(widthOf(value)) : "0%",
        color: p.colors[series]!,
      })),
    };
  });
  return renderFigure(props, p, "bar", {
    yLabels: p.rows.map((row, i) => ({ top: pct(yOf(i)), label: row.label })),
    xLabels: p.ticks.map((tick) => ({ start: pct(placeOf(tick)), label: p.format(tick) })),
    gridLines: p.ticks.map((tick) => ({ start: pct(placeOf(tick)), isBaseline: isBaseline(p, tick) })),
    plot,
  });
}
