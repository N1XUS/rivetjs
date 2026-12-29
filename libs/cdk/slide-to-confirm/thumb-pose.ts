import { clamp } from "../gestures/index.tsx";
import type { SlideBar } from "./bar.ts";

/** Letters fade over this many pixels before the thumb. */
const FADE = 46;

/** One element with the styles that it gets. Only `transform` and `opacity`, so nothing is laid out again. */
export type Styled = [element: HTMLElement, style: Record<string, string | number>];

/** Moves an element sideways, on a layer of its own. */
export const shift = (x: number | string): string =>
  `translate3d(${x}${typeof x === "number" ? "px" : ""}, 0, 0)`;

/** Says how everything stands when the thumb is `value` pixels from its start. */
export function poseThumb(bar: SlideBar, value: number): Styled[] {
  const { sign, thumbWidth, actionWidth } = bar;
  const { fill, action, glow, hint } = bar.parts;
  const parts: Styled[] = [[bar.thumb, { transform: shift(sign * value) }]];
  if (fill) {
    const x = `calc(${-sign * 100}% + ${sign * (thumbWidth + value)}px)`;
    parts.push([fill, { transform: shift(x) }]);
  }
  if (action) {
    // In the middle of the way that is done, once there is room for it.
    const x = value / 2 - actionWidth / 2;
    const room = clamp((value - actionWidth * 0.35) / (actionWidth * 0.75), 0, 1);
    parts.push([action, { transform: `${shift(sign * x)} scale(${0.8 + 0.2 * room})`, opacity: room }]);
  }
  poseLabel(bar, value, parts);
  if (glow) parts.push([glow, { transform: shift(sign * value), opacity: clamp(value / 50, 0, 1) * 0.7 }]);
  if (hint) parts.push([hint, { opacity: clamp(1 - 2.4 * shareOf(bar, value), 0, 1) }]);
  return parts;
}

/** Says how much of the way is done, from 0 to 1. */
export const shareOf = (bar: SlideBar, value: number): number => clamp(value / bar.longest(), 0, 1);

/** Adds the label, which keeps to the middle of the way that is left and fades before the thumb. */
function poseLabel(bar: SlideBar, value: number, parts: Styled[]): void {
  const { sign, whole, letters } = bar;
  const half = value / 2;
  const edge = value + bar.inset() + bar.thumbWidth + 2;
  const light = 1 - 0.5 * shareOf(bar, value);
  if (whole) {
    const free = clamp((whole.end + half - edge) / whole.width, 0, 1);
    parts.push([whole.element, { transform: shift(sign * half), opacity: free * light }]);
  }
  for (const { element, middle } of letters) {
    const free = clamp((middle + half - edge) / FADE, 0, 1);
    const x = sign * (half + (1 - free) * 8);
    parts.push([element, { transform: `${shift(x)} scale(${0.6 + 0.4 * free})`, opacity: free * light }]);
  }
}
