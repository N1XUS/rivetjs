import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { colorOf, defaultFormat, pct } from "../chart/chart.tsx";
import type { ChartDatum } from "../chart/chart.tsx";
import { niceTicks, numeric } from "../chart/chart-math.ts";
import type { Point } from "../chart/chart-math.ts";
import { circlePath, polar, polygonPath, sectorPath } from "../chart/polar-math.ts";
import type { TooltipRow } from "../chart/prepare.ts";

import type { RadarChartProps, RadarSeries } from "./radar-chart.tsx";

/** Length of a spoke, in a drawing of 100 by 100. */
const RADIUS = 38;
/** How far the names stand outside of the spokes. */
const LABEL_GAP = 5;
/** How far a wedge reaches beyond the spokes, so that it is easy to hit. */
const WEDGE_REACH = 6;
/** About how many rings the grid has. */
const VALUE_STEPS = 4;
/** From here to the right a tooltip opens to the left, where it has more room. */
const TOOLTIP_TURNS_AT = 55;
/** Cosine below which a name stands above or below the chart and not beside it. */
const UPRIGHT = 0.2;

/** The shape of one series. */
interface RadarShape {
  /** Path through the values of the series, closed. */
  path: string;
  /** CSS color of the series. */
  color: string;
  /** Whether the inside of the shape has a color. */
  isFilled: boolean;
  /** Whether the shape has a line around it. */
  isOutlined: boolean;
  /** Places of the dots that always show, empty without `dots`. */
  dots: Point[];
}

/** Where something stands in the plot. */
interface RadarPlace {
  /** Distance from the left edge of the plot. */
  left: string;
  /** Distance from the top edge of the plot. */
  top: string;
}

/** A dot of one series that appears together with the tooltip. */
interface RadarDot extends RadarPlace {
  /** CSS color of the series. */
  color: string;
}

/** The point at the end of a spoke where a tooltip hangs. */
interface RadarAnchor extends RadarPlace {
  /** Edge of the tooltip that stands at the point. */
  side: "start" | "end";
}

/** The place of a category name around the chart. */
interface RadarText extends RadarPlace {
  /** Part of the name that stands at the place. */
  align: "start" | "middle" | "end";
}

/** The value of a ring, written next to the first spoke. */
interface RadarTick extends RadarPlace {
  /** The value as `valueFormatter` writes it. */
  label: string;
}

/** The part of the chart around one spoke, which shows its values on hover and focus. */
interface RadarWedge {
  /** Path of the area that reacts, half of the way to each neighbour. */
  path: string;
  /** Name of the category, at the end of the spoke and in the tooltip. */
  label: string;
  /** Name of the wedge for screen readers, with all values. */
  name: string;
  /** One dot per series, on the spoke. */
  dots: RadarDot[];
  /** Place of the tooltip and the side it opens to. */
  anchor: RadarAnchor;
  /** Place of the category name and how it is aligned there. */
  text: RadarText;
  /** Rows of our own tooltip. */
  rows: TooltipRow[];
  /** Tooltip of the app, in place of the rows. */
  custom: JSX.Element | undefined;
}

/** All that a radar chart draws, as plain texts and numbers. */
interface RadarLayout {
  /** Paths of the rings of the grid, from the inside out. */
  rings: string[];
  /** Paths of the lines from the middle to each category. */
  spokes: string[];
  /** The shapes, one for each series. */
  shapes: RadarShape[];
  /** The wedges, one for each category. */
  wedges: RadarWedge[];
  /** Values of the rings, along the first spoke. */
  ticks: RadarTick[];
}

/** Turns values into places: the first category stands at the top, the others follow clockwise. */
interface RadarScale {
  /** Values at which the grid has a ring. */
  levels: number[];
  /** Degrees from one category to the next. */
  step: number;
  /** Radius that belongs to a value. A negative one stands in the middle. */
  radiusOf: (value: number) => number;
  /** Direction of a category in degrees, counter-clockwise from 3 o'clock. */
  angleOf: (i: number) => number;
  /** Place of a value on the spoke of a category. */
  placeOf: (value: number, i: number) => Point;
}

/** Reads the value of a series in a datum. A missing one counts as 0. */
const valueOf = (datum: ChartDatum, series: RadarSeries): number => numeric(datum[series.key]) ?? 0;

/** The props that decide what is drawn, without those for the look around it. */
type RadarData = Pick<
  RadarChartProps,
  "data" | "index" | "series" | "maxValue" | "gridType" | "valueFormatter" | "tooltip"
>;

/** Works out everything that a radar chart draws. */
export function layoutRadar(props: RadarData): RadarLayout {
  const { data, series } = props;
  const format = props.valueFormatter ?? defaultFormat;
  const scale = scaleOf(props);
  /** One ring of the grid, round or with a corner on each spoke. */
  const ringAt = (level: number): string =>
    props.gridType === "circle"
      ? circlePath(scale.radiusOf(level))
      : polygonPath(data.map((_, i) => scale.placeOf(level, i)));
  return {
    rings: scale.levels.map(ringAt),
    spokes: data.map((_, i) => spokeAt(scale.angleOf(i))),
    shapes: series.map((s, i) => shapeOf(s, i, data, scale)),
    wedges: data.map((_, i) => wedgeOf(props, i, scale, format)),
    ticks: scale.levels.map((level) => ({ ...cssPlace(scale.placeOf(level, 0)), label: format(level) })),
  };
}

/** Lays out the values between the middle and the end of the spokes. */
function scaleOf({ data, series, maxValue }: RadarData): RadarScale {
  let largest = 1;
  for (const datum of data) for (const s of series) largest = Math.max(largest, valueOf(datum, s));
  const ticks = niceTicks(0, maxValue ?? largest, VALUE_STEPS);
  const max = maxValue ?? ticks[ticks.length - 1]!;
  const count = Math.max(1, data.length);
  /** Radius that belongs to a value, from 0 up to the end of the spoke. */
  const radiusOf = (value: number) => (Math.max(0, value) / (max || 1)) * RADIUS;
  /** Direction of a category, clockwise from the top. */
  const angleOf = (i: number) => 90 - (i * 360) / count;
  /** Place of a value on the spoke of a category. */
  const placeOf = (value: number, i: number) => polar(radiusOf(value), angleOf(i));
  return {
    levels: ticks.filter((tick) => tick > 0 && tick <= max),
    step: 360 / count,
    radiusOf,
    angleOf,
    placeOf,
  };
}

/** Draws the line from the middle to the end of a spoke. */
function spokeAt(angle: number): string {
  const end = polar(RADIUS, angle);
  return `M50 50 L${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/** Draws one series as a closed shape through its values. */
function shapeOf(series: RadarSeries, i: number, data: ChartDatum[], scale: RadarScale): RadarShape {
  const points = data.map((datum, at) => scale.placeOf(valueOf(datum, series), at));
  return {
    path: polygonPath(points),
    color: colorOf(series, i),
    isFilled: series.fill !== false,
    isOutlined: series.stroke !== false,
    dots: series.dots === true ? points : [],
  };
}

/** Works out the wedge around one spoke: where it is, what it is called and what its tooltip shows. */
function wedgeOf(
  { data, index, series, tooltip }: RadarData,
  i: number,
  scale: RadarScale,
  format: (value: number) => string,
): RadarWedge {
  const label = String(data[i]![index] ?? "");
  const angle = scale.angleOf(i);
  const end = polar(RADIUS, angle);
  const items = series.map((s, at) => {
    const value = valueOf(data[i]!, s);
    return { key: s.key, name: s.label ?? s.key, value, formatted: format(value), color: colorOf(s, at) };
  });
  return {
    path: sectorPath(RADIUS + WEDGE_REACH, 0, angle + scale.step / 2, angle - scale.step / 2),
    label,
    name: `${label}: ${items.map((item) => `${item.name} ${item.formatted}`).join(", ")}`,
    dots: items.map(({ value, color }) => ({ ...cssPlace(scale.placeOf(value, i)), color })),
    anchor: { ...cssPlace(end), side: end.x > TOOLTIP_TURNS_AT ? "start" : "end" },
    text: { ...cssPlace(polar(RADIUS + LABEL_GAP, angle)), align: alignOf(angle) },
    rows: items.map((item) => ({ label: item.name, value: item.formatted, color: item.color })),
    custom: tooltip?.({ index: i, label, items }),
  };
}

/** Writes a point of the drawing as a place in the plot. */
const cssPlace = (point: Point): RadarPlace => ({ left: pct(point.x), top: pct(point.y) });

/** Lets a name grow away from the chart: to the side it stands on, or both ways at the top and bottom. */
function alignOf(angle: number): "start" | "middle" | "end" {
  const sideways = Math.cos((angle * Math.PI) / 180);
  if (Math.abs(sideways) < UPRIGHT) return "middle";
  return sideways > 0 ? "start" : "end";
}
