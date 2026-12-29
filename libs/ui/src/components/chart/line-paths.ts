import { areaPath } from "./chart-math.ts";
import type { Point } from "./chart-math.ts";
import { hasValue } from "./prepare.ts";
import type { Prepared } from "./prepare.ts";

/** How the lines of a chart run through its points. */
export interface LineOptions {
  /** Place of each x value, in percent from the left. */
  xOf: (i: number) => number;
  /** Draws a path through points, straight or curved. */
  curve: (points: Point[]) => string;
  /** Lower edge of a filled area, in percent from the top. */
  baseline: number;
  /** Whether a line goes straight on over missing values. */
  connectsGaps: boolean;
  /** Whether the area below each line is filled as well. */
  isFilled: boolean;
}

/** The two paths of one series, as `d` of an SVG path. */
export interface LinePaths {
  /** The line itself, in several pieces when values are missing. */
  line: string;
  /** The area below it, empty when it is not filled. */
  area: string;
}

/** One series, ready to be drawn. */
export interface DrawnLine extends LinePaths {
  /** CSS color of the line and its area. */
  color: string;
  /** Id of the gradient that fills the area. */
  gradient: string;
  /** Whether the line is dashed, for a comparison or a target. */
  dashed: boolean;
}

/** Draws one series by itself: one piece per run of values, so a missing value leaves a gap. */
export function linePaths(p: Prepared, series: number, options: LineOptions): LinePaths {
  const { xOf, curve, baseline, connectsGaps, isFilled } = options;
  const runs = runsOf(p, series, connectsGaps).map((run) =>
    run.map((i) => ({ x: xOf(i), y: p.y(p.rows[i]!.values[series]!) })),
  );
  const lines = runs.map((points) => curve(points));
  const areas = isFilled ? runs.map((points, k) => areaPath(lines[k]!, points, baseline)) : [];
  return { line: lines.join(" "), area: areas.join(" ") };
}

/** Draws one series on top of the ones before it. A missing value counts as 0, so that every layer is closed. */
export function stackedPaths(p: Prepared, series: number, options: LineOptions): LinePaths {
  const { xOf, curve, baseline } = options;
  /** Finds the upper edge of a layer, from left to right. */
  const edgeOf = (layer: number): Point[] =>
    p.rows.map((row, i) => ({ x: xOf(i), y: p.y(row.sums[layer]!) }));
  const points = edgeOf(series);
  const line = curve(points);
  if (series === 0) return { line, area: areaPath(line, points, baseline) };
  const wayBack = curve(edgeOf(series - 1).reverse());
  return { line, area: `${line} ${wayBack.replace(/^M/, "L")} Z` };
}

/** Finds the runs of values without a gap in between, as indices of the rows. */
function runsOf(p: Prepared, series: number, connectsGaps: boolean): number[][] {
  const runs: number[][] = [];
  let run: number[] = [];
  p.rows.forEach((row, i) => {
    if (hasValue(row, series)) run.push(i);
    else if (!connectsGaps && run.length) {
      runs.push(run);
      run = [];
    }
  });
  if (run.length) runs.push(run);
  return runs;
}
