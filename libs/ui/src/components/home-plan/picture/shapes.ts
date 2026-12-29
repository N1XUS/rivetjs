import type { Box, Line, Point } from "@rivetjs/cdk/home-plan";

/** The attributes of an SVG `rect`. */
interface RectShape {
  /** Its left edge, in units of the plan. */
  x: number;
  /** Its top edge, in units of the plan. */
  y: number;
  /** How wide it is, in units of the plan. */
  width: number;
  /** How high it is, in units of the plan. */
  height: number;
}

/** Turns a box of the plan into the attributes of a `rect`. */
export const rectOf = ([left, top, right, bottom]: Box): RectShape => ({
  x: left,
  y: top,
  width: right - left,
  height: bottom - top,
});

/** Writes points as a closed SVG path. Points on one spot are written once. */
export const pathOf = (points: readonly Point[]): string => {
  const steps = points.map((point) => point.map((part) => +part.toFixed(1)).join(" "));
  return `M${steps.filter((step, i) => step !== steps[i - 1]).join("L")}Z`;
};

/** Writes a line of the plan as an SVG path. */
export const linePath = ([a, b, c, d]: Line): string => `M${a} ${b}L${c} ${d}`;
