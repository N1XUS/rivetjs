import { clamp, directionOf } from "../gestures/index.tsx";
import { placeError } from "./error-place.ts";
import type { MorphParts } from "./parts.ts";
import { MARGIN, pixelsOf, px } from "./pixels.ts";
import type { MorphButtonOptions, MorphButtonStatus } from "./types.ts";

/** Everything the springs move. Read from the CSS of a status it says where all of it rests. */
export interface Rest {
  /** Left edge of the shape in the root, in pixels. */
  x: number;
  /** Upper edge of the shape in the root, in pixels. */
  y: number;
  /** Width of the shape, in pixels. */
  w: number;
  /** Height of the shape, in pixels. */
  h: number;
  /** Radius of the corners of the shape. */
  r: number;
  /** Scale of the whole shape, below 1 after a pull. */
  zoom: number;
  /** Pixels aside while the shape shakes after a failure. */
  nudge: number;
  /** Middle of the picture, from its start edge. */
  photoX: number;
  /** Middle of the picture, from above. */
  photoY: number;
  /** Scale of the picture, 0 when it is gone. */
  photo: number;
  /** Radius of the corners of the picture. */
  photoR: number;
  /** Middle of the disc, from its start edge. */
  discX: number;
  /** Middle of the disc, from above. */
  discY: number;
  /** Scale of the disc, 0 when it is gone. */
  disc: number;
  /** How much of the check in the disc is drawn, 0 to 1. */
  tick: number;
  /** Scale of the bar along its way, 0 when it is gone. */
  bar: number;
}

/** The name of one number the springs move. */
export type Part = keyof Rest;

/** Where a round part lies, as its CSS says. */
interface Round {
  /** Its middle, from the start edge. */
  x: number;
  /** Its middle, from the upper edge. */
  y: number;
  /** Its scale, 0 when it is hidden. */
  scale: number;
  /** The radius of its corners. */
  corner: number;
}

/** Reads where everything belongs in the status that is set, and keeps shape and error on the screen. */
export function readRest(
  { root, shape, photo, disc, bar, error }: MorphParts,
  options: MorphButtonOptions,
  status: MorphButtonStatus,
): Rest {
  const style = getComputedStyle(shape);
  const room = getComputedStyle(root);
  const w = pixelsOf(style.width);
  const h = pixelsOf(style.height);
  const x = (pixelsOf(room.width) - w) * shareOnTheLeft(root, options.align);

  const box = root.getBoundingClientRect();
  const screen = root.ownerDocument.documentElement.clientWidth;
  const shift = status === "idle" || !w ? 0 : shiftIntoScreen(box, box.left + x, w, screen);
  if (shift) root.style.setProperty("--morph-button-shift", px(shift));
  else root.style.removeProperty("--morph-button-shift");
  if (status === "failed" && error) {
    placeError(root, error, options.errorSide ?? "bottom", { left: box.left + x + shift, width: w, screen });
  }

  const picture = roundOf(photo);
  const badge = roundOf(disc);
  return {
    x: x + shift,
    y: (pixelsOf(room.height) - h) * shareAbove(options.side),
    w,
    h,
    r: Math.min(pixelsOf(style.borderTopLeftRadius), w / 2, h / 2),
    zoom: 1,
    nudge: 0,
    photoX: picture.x,
    photoY: picture.y,
    photo: picture.scale,
    photoR: picture.corner,
    discX: badge.x,
    discY: badge.y,
    disc: badge.scale,
    tick: badge.scale ? 1 : 0,
    bar: bar ? scaleOf(getComputedStyle(bar)) : 0,
  };
}

/** How much of the difference in width lies left of the shape: none, half or all of it. */
function shareOnTheLeft(root: HTMLElement, align: MorphButtonOptions["align"] = "center"): number {
  if (align === "center") return 0.5;
  const isLeftToRight = directionOf(root) === 1;
  return (align === "start") === isLeftToRight ? 0 : 1;
}

/** How much of the difference in height lies above the shape. */
function shareAbove(side: MorphButtonOptions["side"] = "center"): number {
  if (side === "top") return 1;
  return side === "bottom" ? 0 : 0.5;
}

/** How far the shape moves to stay on the screen, as far from the edge as the button is, at most by the margin. */
function shiftIntoScreen(button: DOMRect, left: number, width: number, screen: number): number {
  const margin = clamp(Math.min(button.left, screen - button.right), 0, MARGIN);
  return clamp(left, margin, Math.max(margin, screen - margin - width)) - left;
}

/** Reads place, scale and corner of a round part, all 0 when it is not there. */
function roundOf(element: HTMLElement | null): Round {
  if (!element) return { x: 0, y: 0, scale: 0, corner: 0 };
  const style = getComputedStyle(element);
  const half = pixelsOf(style.width) / 2;
  return {
    x: pixelsOf(style.insetInlineStart) + half,
    y: pixelsOf(style.top) + half,
    scale: scaleOf(style),
    corner: pixelsOf(style.borderTopLeftRadius),
  };
}

/** Reads the scale out of a computed transform, 1 without one. */
const scaleOf = (style: CSSStyleDeclaration): number =>
  Number(/^matrix\(([^,]+)/.exec(style.transform)?.[1] ?? 1);
