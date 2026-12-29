import { clamp, directionOf } from "../gestures/index.tsx";
import type { Flight } from "./flight.ts";
import type { MorphParts } from "./parts.ts";
import { px } from "./pixels.ts";
import type { Rest } from "./rest.ts";
import { RATE } from "./springs.ts";

/** Length of lucide's check in its own units. */
const TICK = 22.63;

/** What the shape gets for the length of a change. The limits of a status would cut the way to the next one. */
const IN_FLIGHT = {
  position: "absolute",
  left: "0",
  top: "0",
  margin: "0",
  translate: "none",
  "min-width": "0",
  "max-width": "none",
  "min-height": "0",
};
const CARD_STYLES = ["position", "inset-inline-start", "top", "width"];

/** Frees shape, card and disc from the CSS of the status, so that keyframes can move them. */
export function holdShape({ shape, disc }: MorphParts, rest: Rest): void {
  for (const [name, value] of Object.entries(IN_FLIGHT)) shape.style.setProperty(name, value);
  // Its place may be a share of the width, which is on its way now.
  if (disc) disc.style.insetInlineStart = px(rest.discX - disc.offsetWidth / 2);
}

/** Keeps a card as wide as given while the shape around it changes. */
export function holdCard({ card }: MorphParts, width: string): void {
  Object.assign(card.style, { position: "absolute", insetInlineStart: "0", top: "0", width });
}

/** Leaves the parts to the CSS of the status again. */
export function releaseShape({ shape, card, disc }: MorphParts): void {
  for (const name of Object.keys(IN_FLIGHT)) shape.style.removeProperty(name);
  for (const name of CARD_STYLES) card.style.removeProperty(name);
  disc?.style.removeProperty("inset-inline-start");
}

/** Hands the planned springs to the browser as keyframes, one list per part. Returns the animation of the shape. */
export function playShape(flight: Flight, parts: MorphParts, steps: readonly Rest[], rest: Rest): Animation {
  const timing = { duration: ((steps.length - 1) * 1000) / RATE };
  const direction = directionOf(parts.root);
  /** Places a round part by its middle, from where the CSS has it. */
  const placed = (x: number, y: number, scale: number): string =>
    `translate(${px(x * direction)}, ${px(y)}) scale(${Math.max(0, scale).toFixed(4)})`;

  const shape = flight.play(parts.shape, steps.map(shapeFrame), timing)!;
  const photoFrames = steps.map((at) => ({
    transform: placed(at.photoX - rest.photoX, at.photoY - rest.photoY, at.photo),
    borderRadius: px(Math.max(0, at.photoR)),
  }));
  flight.play(parts.photo, photoFrames, timing);
  const discFrames = steps.map((at) => ({
    transform: placed(at.discX - rest.discX, at.discY - rest.discY, at.disc),
  }));
  flight.play(parts.disc, discFrames, timing);
  if (rest.tick) flight.play(parts.check, steps.map(checkFrame), timing);
  flight.play(parts.bar, steps.map(barFrame), timing);
  return shape;
}

/** Place, size and corners of the shape at one moment. */
const shapeFrame = (at: Rest): Keyframe => ({
  transform: `translate(${px(at.x + at.nudge)}, ${px(at.y)}) scale(${at.zoom.toFixed(4)})`,
  width: px(Math.max(0, at.w)),
  height: px(Math.max(0, at.h)),
  borderRadius: px(clamp(at.r, 0, Math.min(at.w, at.h) / 2)),
});

/** How much of the check is drawn. Lucide begins at the long end: a negative offset begins at the short one, as a hand does. */
const checkFrame = ({ tick }: Rest): Keyframe => ({
  strokeDasharray: `${TICK} ${2 * TICK}`,
  strokeDashoffset: `${(1.2 * TICK * (clamp(tick, 0, 1) - 1)).toFixed(2)}`,
});

/** How long the bar is, which the CSS hides at the end. */
const barFrame = ({ bar }: Rest): Keyframe => ({
  transform: `scaleX(${clamp(bar, 0, 1).toFixed(4)})`,
  visibility: "visible",
});
