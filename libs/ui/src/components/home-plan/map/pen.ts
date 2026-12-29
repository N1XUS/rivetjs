import { HOME_MAP_MATRIX, HOME_MAP_UP, homeMapView } from "@rivetjs/cdk/home-plan";
import type { Box, HomeMapPlace, HomePlanShape } from "@rivetjs/cdk/home-plan";

const [A, B, C, D] = HOME_MAP_MATRIX;

/** Finds places in the first picture of a map, for drawings on the ground or above it. */
export interface HomeMapPen {
  /** Transform of a group that lies on the ground, or `z` above it, in units of the plan. */
  flat(z?: number): string;
  /** Where a point of the plan is in the picture, `z` above the ground. */
  at(x: number, y: number, z?: number): readonly [number, number];
  /** Pixels per unit when the picture is `width` pixels wide. */
  scale(width: number): number;
  /** The `viewBox` of the picture, for another `svg` right above it. */
  viewBox: string;
}

/** Writes a number with one digit after the point at most. */
export const short = (value: number): number => +value.toFixed(1);

/** Creates the pen of a picture with this shape (width divided by height). */
export function createMapPen(plan: HomePlanShape, place: HomeMapPlace, aspect: number): HomeMapPen {
  const view = homeMapView(plan, place);
  const width = Math.max(view.width, view.height * aspect);
  const height = width / aspect;
  const pen: HomeMapPen = {
    at: (x, y, z = 0) => [
      short((x - view.x) * A + (y - view.y) * C),
      short((x - view.x) * B + (y - view.y) * D - z * HOME_MAP_UP),
    ],
    flat: (z = 0) => {
      const matrix = [A, B, C, D].map((part) => part.toFixed(4)).join(" ");
      return `matrix(${matrix} ${pen.at(0, 0, z).join(" ")})`;
    },
    scale: (pixels) => pixels / width,
    viewBox: `${short(-width / 2)} ${short(-height / 2)} ${short(width)} ${short(height)}`,
  };
  return pen;
}

/** A corner of a side that stands: a point of the plan and its height. */
type Corner = readonly [x: number, y: number, z: number];

/** Writes a side between some corners as a closed SVG path. */
export const sidePath = ({ at }: HomeMapPen, corners: readonly Corner[]): string =>
  `M${corners.map((corner) => at(...corner).join(" ")).join("L")}Z`;

/** The attributes of a `rect` with round corners, for a box of the plan. */
export const roundRect = ([left, top, right, bottom]: Box, corner = 0) => ({
  x: left,
  y: top,
  width: right - left,
  height: bottom - top,
  rx: corner,
});
