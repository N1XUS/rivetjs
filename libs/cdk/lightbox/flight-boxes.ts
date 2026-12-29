import type { Box } from "../panel-motion/types.ts";

/** Left, top, right and bottom side of a box, to cut one box with another. */
export type Sides = readonly [left: number, top: number, right: number, bottom: number];

/** Splits a box into the places of its four sides. */
export const sidesOf = ({ left, top, width, height }: Box): Sides => [left, top, left + width, top + height];

/** Makes a box of the places of its four sides. */
export const boxOf = ([left, top, right, bottom]: Sides): Box => ({
  left,
  top,
  width: right - left,
  height: bottom - top,
});

/** What two boxes have in common. Its right side may lie left of its left one: then it is nothing. */
export const overlapOf = (one: Sides, other: Sides): Sides => [
  Math.max(one[0], other[0]),
  Math.max(one[1], other[1]),
  Math.min(one[2], other[2]),
  Math.min(one[3], other[3]),
];

/** The point in the middle of a box, sideways and down. */
export const centerOf = ({ left, top, width, height }: Box): [x: number, y: number] => [
  left + width / 2,
  top + height / 2,
];

/** The number at a share of the way from one to another. */
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

/** The box at a share of the way from one to another. */
export const mixBoxes = (from: Box, to: Box, share: number): Box => ({
  left: mix(from.left, to.left, share),
  top: mix(from.top, to.top, share),
  width: mix(from.width, to.width, share),
  height: mix(from.height, to.height, share),
});

/** Tells whether any of a box lies in the window. */
export const isInWindow = ({ left, top, width, height }: Box): boolean =>
  left < innerWidth && top < innerHeight && left + width > 0 && top + height > 0;

/** The smallest box of a given shape that covers another one, around the same middle. */
export function coverOf(box: Box, ratio: number): Box {
  const width = Math.max(box.width, box.height * ratio);
  const height = width / ratio;
  const [x, y] = centerOf(box);
  return { left: x - width / 2, top: y - width / ratio / 2, width, height };
}
