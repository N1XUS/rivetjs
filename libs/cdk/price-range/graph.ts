import { clamp } from "../gestures/utils.ts";
import { HILL_POINTS, HILL_SPILL, litIn } from "./shelf.ts";
import type { PriceRangeValue, PriceShelf } from "./shelf.ts";

/** How the products are drawn: as one hill, as a bar for each column, or as a dot for each product. */
export type PriceForm = "hills" | "bars" | "dots";

/** All forms in the order in which one turns into the next. The place in this list is the number of the form. */
export const PRICE_FORMS: readonly PriceForm[] = ["hills", "bars", "dots"];

/** One dot is one product. In a column with more of them than this they would be too small to see, and bars take their place. */
export const MOST_DOTS = 24;

/** The box of the paths. It is stretched over the space there is. */
const BOX = 1000;
/** Part of a column that is filled by its bar, and part of a place that is filled by its dot. */
const BAR = 0.68;
const DOT = 0.76;
/** Radius of the upper corners of a bar, in pixels. */
const CORNER = 2;
/** Points on the upper edge of a slice, while the hill splits into bars. */
const SLICE_POINTS = 4;

/** Pixels the box is stretched over. Only round corners and the pieces between bars and dots need them. */
export interface GraphSize {
  /** Width of the scale in pixels. */
  width: number;
  /** Height of the picture in pixels. */
  height: number;
}

/** What the server assumes: a phone. */
export const USUAL_SIZE: GraphSize = { width: 320, height: 150 };

/** The hill and the bars as the `d` of three paths, and how much of each is seen. */
export interface GraphPaths {
  /** What is filled under the line. */
  area: string;
  /** How much of the area is seen, 0 to 1. */
  areaOpacity: number;
  /** The upper edge of the hill. */
  line: string;
  /** How much of the line is seen, 0 to 1. */
  lineOpacity: number;
  /** The bars, and the pieces of them. */
  solid: string;
  /** How much of the bars is seen, 0 to 1. */
  solidOpacity: number;
}

/** What the hill and the bars are made from. */
type Columns = Pick<PriceShelf, "counts" | "most">;

/** A box in pixels, with its round corners. */
interface Box {
  /** Left edge, from the lower end of the scale. */
  x: number;
  /** Upper edge, from the top of the picture. */
  y: number;
  /** Width of the box in pixels. */
  width: number;
  /** Height of the box in pixels. */
  height: number;
  /** Radius of the two upper corners. */
  top: number;
  /** Radius of the two lower corners. */
  bottom: number;
}

/** The form a shelf is really drawn in: too many dots become bars. */
export const formOf = (shelf: PriceShelf, form: PriceForm): PriceForm =>
  form === "dots" && shelf.most > MOST_DOTS ? "bars" : form;

/**
 * Draws the hill and the bars, `form` from 0 to 1. In between the hill splits into slices, and each slice becomes a bar. The server
 * draws the first picture with it, the browser all others.
 */
export function graphPaths(
  shelf: Columns & Pick<PriceShelf, "hill">,
  form: number,
  size: GraphSize = USUAL_SIZE,
): GraphPaths {
  const split = clamp(form, 0, 1);
  const line = split < 0.34 ? hillLine(shelf.hill, size) : "";
  const paths: GraphPaths = {
    area: "",
    areaOpacity: 0.75 * (1 - split),
    line,
    lineOpacity: clamp(1 - split * 3, 0, 1),
    solid: "",
    solidOpacity: split,
  };
  if (split === 0) return { ...paths, area: `${line}V${BOX}H${short(-HILL_SPILL * BOX)}Z` };
  if (split === 1) return { ...paths, solid: barPath(shelf, size) };
  const slices = slicePath(shelf, split, size);
  return { ...paths, area: slices, solid: slices };
}

/** Draws bars that split into dots, `form` from 1 to 2, as two paths: products outside the range and products in it. */
export function piecePaths(
  shelf: PriceShelf,
  value: PriceRangeValue,
  form: number,
  size: GraphSize,
): [out: string, lit: string] {
  const split = clamp(form - 1, 0, 1);
  const step = size.width / shelf.counts.length;
  const unit = size.height / shelf.most;
  const pitch = mix(unit, Math.min(step, unit), split);
  const dot = Math.min(step, unit) * DOT;
  const width = mix(step * BAR, dot, split);
  const height = mix(pitch + 0.4, dot, split);
  const round = (dot / 2) * split;
  // The highest piece of a bar keeps the corners of the bar until it is a dot.
  const roundTop = Math.max(round, Math.min(CORNER, width / 2) * (1 - split));
  return pathsOfProducts(shelf, value, (column, k) => {
    const x = column * step + (step - width) / 2;
    const y = size.height - (k + 1) * pitch + (pitch - height) / 2;
    const isTop = k === shelf.counts[column]! - 1;
    return boxPath({ x, y, width, height, top: isTop ? roundTop : round, bottom: round }, size);
  });
}

/**
 * Draws dots at rest as points in a box of one column × one product, to be drawn as the round ends of very short lines with a
 * `non-scaling-stroke`. So they are round however the box is stretched, and the server does not have to know the width.
 * Not without a length: Safari scales the ends of such lines with the box.
 */
export const dotPaths = (shelf: PriceShelf, value: PriceRangeValue): [out: string, lit: string] =>
  pathsOfProducts(shelf, value, (column, k) => `M${column + 0.5} ${shelf.most - k - 0.5}h.01`);

/** Draws each product with `draw`, into one path for those outside the range and one for those in it. */
function pathsOfProducts(
  shelf: PriceShelf,
  value: PriceRangeValue,
  draw: (column: number, k: number) => string,
): [out: string, lit: string] {
  const paths: [out: string, lit: string] = ["", ""];
  shelf.counts.forEach((count, column) => {
    const [low, high] = litIn(shelf, column, value);
    for (let k = 0; k < count; k++) paths[k >= low && k < high ? 1 : 0] += draw(column, k);
  });
  return paths;
}

/** The value at `t` between two others. */
const mix = (from: number, to: number, t: number): number => from + (to - from) * t;

/** Writes a number with one decimal at most, which keeps the paths short. */
const short = (value: number): string => String(Math.round(value * 10) / 10);

/** Height of the hill at a share of the scale. */
const hillAt = (hill: readonly number[], share: number): number => {
  const points = HILL_POINTS - 1;
  const at = clamp(((share + HILL_SPILL) / (1 + 2 * HILL_SPILL)) * points, 0, points - 0.001);
  const low = Math.floor(at);
  return mix(hill[low]!, hill[low + 1]!, at - low);
};

/** Where the upper edge of the hill is in the box. It lies a little over the ground, so the whole line is seen there. */
const hillEdge = (hill: readonly number[], share: number, size: GraphSize): number => {
  const lift = (2 * BOX) / size.height;
  return BOX - lift - hillAt(hill, share) * (BOX - 2 * lift);
};

/** The upper edge of the hill as a path. */
const hillLine = (hill: readonly number[], size: GraphSize): string =>
  hill
    .map((_, i) => {
      const share = (i / (HILL_POINTS - 1)) * (1 + 2 * HILL_SPILL) - HILL_SPILL;
      return `${i ? "L" : "M"}${short(share * BOX)} ${short(hillEdge(hill, share, size))}`;
    })
    .join("");

/** The hill cut into slices, one for each column, on their way to be bars. */
function slicePath(
  { counts, hill, most }: Columns & Pick<PriceShelf, "hill">,
  split: number,
  size: GraphSize,
): string {
  const step = 1 / counts.length;
  const width = step * mix(1.02, BAR, split);
  /** Draws one slice, whose upper edge goes from the hill to the top of the bar. */
  const slice = (left: number, right: number, height: number): string => {
    let path = `M${short(left * BOX)} ${BOX}`;
    for (let k = 0; k <= SLICE_POINTS; k++) {
      const share = mix(left, right, k / SLICE_POINTS);
      const edge = mix(hillEdge(hill, share, size), BOX - height * BOX, split);
      path += `L${short(share * BOX)} ${short(edge)}`;
    }
    return `${path}V${BOX}Z`;
  };
  const slices = counts.map((count, i) =>
    slice(i * step + (step - width) / 2, i * step + (step + width) / 2, count / most),
  );
  // What the hill has beside the scale goes down into the ground.
  return slice(-HILL_SPILL, 0, 0) + slices.join("") + slice(1, 1 + HILL_SPILL, 0);
}

/** One bar for each column with products. */
function barPath({ counts, most }: Columns, size: GraphSize): string {
  const step = size.width / counts.length;
  const width = step * BAR;
  return counts
    .map((count, i) => {
      if (!count) return "";
      const height = (count / most) * size.height;
      const x = i * step + (step - width) / 2;
      const top = Math.min(CORNER, width / 2, height);
      return boxPath({ x, y: size.height - height, width, height, top, bottom: 0 }, size);
    })
    .join("");
}

/** Draws a box with round corners. It is given in pixels and drawn in the box that is stretched over them. */
function boxPath({ x, y, width, height, top, bottom }: Box, size: GraphSize): string {
  const [scaleX, scaleY] = [BOX / size.width, BOX / size.height];
  /** Writes a place from left to right in the box. */
  const across = (pixels: number): string => short(pixels * scaleX);
  /** Writes a place from top to bottom in the box. */
  const down = (pixels: number): string => short(pixels * scaleY);
  /** Draws a quarter of a circle, unless it is too small to be seen. */
  const corner = (radius: number, dx: number, dy: number): string => {
    if (radius <= 0.05) return "";
    return `a${across(radius)} ${down(radius)} 0 0 1 ${across(dx * radius)} ${down(dy * radius)}`;
  };
  return [
    `M${across(x)} ${down(y + top)}`,
    `${corner(top, 1, -1)}H${across(x + width - top)}`,
    `${corner(top, 1, 1)}V${down(y + height - bottom)}`,
    `${corner(bottom, -1, 1)}H${across(x + bottom)}`,
    `${corner(bottom, -1, -1)}Z`,
  ].join("");
}
