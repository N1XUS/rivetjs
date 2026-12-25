// The graph of a shelf as SVG paths, in a box of 1000 × 1000 that is stretched over the space there is. One graph in three forms, all
// from the same products: `F` = 0 a hill, 1 bars, 2 dots. In between the hill splits into bars, and the bars into one dot per product.
// Pure functions: the server draws the first picture with them, and the browser every picture between two forms.
import { clamp } from "../gestures/utils.ts";
import { HILL_POINTS, HILL_SPILL, litIn, type PriceRangeValue, type PriceShelf } from "./shelf.ts";

export type PriceForm = "hills" | "bars" | "dots";

export const PRICE_FORMS: readonly PriceForm[] = ["hills", "bars", "dots"];

/** One dot is one product. In a column with more of them than this they would be too small to see, and bars take their place. */
export const MOST_DOTS = 24;

/** The form a shelf is really drawn in. */
export const formOf = (shelf: PriceShelf, form: PriceForm): PriceForm => (form === "dots" && shelf.most > MOST_DOTS ? "bars" : form);

/** Pixels the box is stretched over. Only round corners and the pieces between bars and dots need them. */
export interface GraphSize {
  width: number;
  height: number;
}

/** What the server assumes: a phone. */
export const USUAL_SIZE: GraphSize = { width: 320, height: 150 };

export interface GraphPaths {
  /** Under the line. */
  area: string;
  areaOpacity: number;
  line: string;
  lineOpacity: number;
  /** Bars, and the pieces of them. */
  solid: string;
  solidOpacity: number;
}

const BOX = 1000;
/** Part of a column that is filled. */
const BAR = 0.68;
const DOT = 0.76;
const mix = (from: number, to: number, t: number): number => from + (to - from) * t;
const n = (value: number): string => String(Math.round(value * 10) / 10);

/** Height of the hill at a share of the scale. */
const hillAt = (hill: readonly number[], x: number): number => {
  const at = clamp(((x + HILL_SPILL) / (1 + 2 * HILL_SPILL)) * (HILL_POINTS - 1), 0, HILL_POINTS - 1.001);
  const low = Math.floor(at);
  return mix(hill[low]!, hill[low + 1]!, at - low);
};

/** Hill and bars, `form` from 0 to 1. */
export function graphPaths(shelf: Pick<PriceShelf, "counts" | "most" | "hill">, form: number, size: GraphSize = USUAL_SIZE): GraphPaths {
  const split = clamp(form, 0, 1);
  // The line lies on the ground where there is nothing, and is seen as a whole there.
  const lift = (2 * BOX) / size.height;
  const ground = (x: number): number => BOX - lift - hillAt(shelf.hill, x) * (BOX - 2 * lift);
  let line = "";
  if (split < 0.34)
    line = shelf.hill
      .map((_, i) => {
        const x = (i / (HILL_POINTS - 1)) * (1 + 2 * HILL_SPILL) - HILL_SPILL;
        return `${i ? "L" : "M"}${n(x * BOX)} ${n(ground(x))}`;
      })
      .join("");
  const paths: GraphPaths = { area: "", areaOpacity: 0.75 * (1 - split), line, lineOpacity: clamp(1 - split * 3, 0, 1), solid: "", solidOpacity: split };
  if (split === 0) return { ...paths, area: `${line}V${BOX}H${n(-HILL_SPILL * BOX)}Z` };
  if (split === 1) return { ...paths, solid: barPath(shelf, size) };
  const step = 1 / shelf.counts.length;
  const width = step * mix(1.02, BAR, split);
  const slice = (left: number, right: number, height: number): string => {
    let path = `M${n(left * BOX)} ${BOX}`;
    for (let k = 0; k <= 4; k++) {
      const x = mix(left, right, k / 4);
      path += `L${n(x * BOX)} ${n(mix(ground(x), BOX - height * BOX, split))}`;
    }
    return `${path}V${BOX}Z`;
  };
  const slices = shelf.counts.map((count, i) => slice(i * step + (step - width) / 2, i * step + (step + width) / 2, count / shelf.most));
  const solid = slice(-HILL_SPILL, 0, 0) + slices.join("") + slice(1, 1 + HILL_SPILL, 0);
  return { ...paths, area: solid, solid };
}

const rect = (x: number, y: number, width: number, height: number, top: number, bottom: number, { width: w, height: h }: GraphSize): string => {
  const [sx, sy] = [BOX / w, BOX / h];
  const corner = (radius: number, dx: number, dy: number): string =>
    radius > 0.05 ? `a${n(radius * sx)} ${n(radius * sy)} 0 0 1 ${n(dx * radius * sx)} ${n(dy * radius * sy)}` : "";
  return `M${n(x * sx)} ${n((y + top) * sy)}${corner(top, 1, -1)}H${n((x + width - top) * sx)}${corner(top, 1, 1)}V${n((y + height - bottom) * sy)}${corner(bottom, -1, 1)}H${n((x + bottom) * sx)}${corner(bottom, -1, -1)}Z`;
};

function barPath(shelf: Pick<PriceShelf, "counts" | "most">, size: GraphSize): string {
  const step = size.width / shelf.counts.length;
  const width = step * BAR;
  return shelf.counts
    .map((count, i) => {
      const height = (count / shelf.most) * size.height;
      return count ? rect(i * step + (step - width) / 2, size.height - height, width, height, Math.min(2, width / 2, height), 0, size) : "";
    })
    .join("");
}

/** Bars that split into dots, `form` from 1 to 2, as two paths: products outside the range and products in it. */
export function piecePaths(shelf: PriceShelf, value: PriceRangeValue, form: number, size: GraphSize): [out: string, lit: string] {
  const split = clamp(form - 1, 0, 1);
  const step = size.width / shelf.counts.length;
  const unit = size.height / shelf.most;
  const pitch = mix(unit, Math.min(step, unit), split);
  const dot = Math.min(step, unit) * DOT;
  const width = mix(step * BAR, dot, split);
  const height = mix(pitch + 0.4, dot, split);
  const round = (dot / 2) * split;
  const paths: [string, string] = ["", ""];
  shelf.counts.forEach((count, i) => {
    const [low, high] = litIn(shelf, i, value);
    for (let k = 0; k < count; k++) {
      const top = k === count - 1 ? Math.max(round, Math.min(2, width / 2) * (1 - split)) : round;
      const y = size.height - (k + 1) * pitch + (pitch - height) / 2;
      paths[k >= low && k < high ? 1 : 0] += rect(i * step + (step - width) / 2, y, width, height, top, round, size);
    }
  });
  return paths;
}

/**
 * Dots at rest as points in a box of one column × one product, to be drawn as the round ends of very short lines with a
 * `non-scaling-stroke`. So they are round however the box is stretched, and the server does not have to know the width.
 * Not without a length: Safari scales the ends of such lines with the box.
 */
export function dotPaths(shelf: PriceShelf, value: PriceRangeValue): [out: string, lit: string] {
  const paths: [string, string] = ["", ""];
  shelf.counts.forEach((count, i) => {
    const [low, high] = litIn(shelf, i, value);
    for (let k = 0; k < count; k++) paths[k >= low && k < high ? 1 : 0] += `M${i + 0.5} ${shelf.most - k - 0.5}h.01`;
  });
  return paths;
}
