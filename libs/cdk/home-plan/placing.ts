import { clamp } from "../gestures/index.tsx";
import { middleOf } from "./plan.ts";
import type { Box, HomeRoom, Point } from "./plan.ts";

/** Finds the pixel of a point of the plan, as the painter of a floor does. */
export type FindPixel = (x: number, y: number, z?: number) => [number, number];

/** Finds all parts with a name such as `data-home-plan-room` and keeps them by the value of that attribute. */
export function collectNamed(root: HTMLElement, name: string, into: Map<string, HTMLElement>): void {
  const attribute = `data-home-plan-${name}`;
  into.clear();
  for (const element of root.querySelectorAll<HTMLElement>(`[${attribute}]`)) {
    into.set(element.getAttribute(attribute)!, element);
  }
}

/** Calls back when parts of the page come, go or change one of these attributes. Returns how to stop. */
export function watchParts(root: HTMLElement, attributes: string[], onChange: () => void): () => void {
  const watcher = new root.ownerDocument.defaultView!.MutationObserver(onChange);
  watcher.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: attributes });
  return () => watcher.disconnect();
}

/** Reads where the app has put a marker, from `data-at="x y"`. */
export function markerPoint({ dataset }: HTMLElement): Point {
  const [x = 0, y = 0] = (dataset.at ?? "").split(" ").map(Number);
  return [x, y];
}

/** How much of a part is still seen while other rooms are this much open. */
export const seenBeside = (others: number): number => clamp(1 - others * 1.6, 0, 1);

/** Puts the middle of a part at a pixel. */
export function centerAt(element: HTMLElement, x: number, y: number): void {
  element.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
}

/** Puts the name of a room into its corner on the flat plan, and to its middle the more the home stands. */
export function placeTag(tag: HTMLElement, { box, labelAt }: HomeRoom, at: FindPixel, share: number): void {
  const [x0, y0] = labelAt ? at(...labelAt) : at(box[0] + 12, box[1] + 10);
  const [x1, y1] = at(...middleOf(box));
  const [x, y] = [x0 + (x1 - x0) * share, y0 + (y1 - y0) * share];
  tag.style.transform = `translate(${x}px,${y}px) translate(${-50 * share}%,${-50 * share}%)`;
}

/** The four corners of a box as pixels, `z` above the floor. */
export const cornersOf = (at: FindPixel, [a, b, c, d]: Box, z = 0): Point[] => [
  at(a, b, z),
  at(c, b, z),
  at(c, d, z),
  at(a, d, z),
];

/** A box without the 3 units next to its walls: so much of a room can be pressed. */
export const insideOf = ([a, b, c, d]: Box): Box => [a + 3, b + 3, c - 3, d - 3];

/** Cuts a button to the shape between some pixels, so that it is pressed where it is seen. */
export function clipTo(button: HTMLElement, points: readonly Point[]): void {
  const corners = points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`);
  button.style.clipPath = `polygon(${corners.join(",")})`;
}
