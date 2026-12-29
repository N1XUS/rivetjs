import { clamp, directionOf, ownParts } from "../gestures/index.tsx";
import { SMOOTH } from "./fades.ts";
import type { Flight } from "./flight.ts";
import { KIND } from "./parts.ts";
import type { MorphParts } from "./parts.ts";
import { px } from "./pixels.ts";

/** A little past its place and back. */
const HOP = "cubic-bezier(.2, .9, .3, 1.12)";
/** The first line arrives, and each next one this much later, in ms. */
const FIRST_LINE = 100;
const NEXT_LINE = 34;
const FADE_IN = 180;
const MOVE_IN = 340;
const FADE_OUT = 110;

/** Everything in a card a person can use with keys. */
const CONTROLS =
  "button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex='0']";

/** How a line of the card is seen at one moment. */
interface LineLook {
  /** Its opacity, as the browser writes it. */
  opacity: string;
  /** How far it is moved, as a style. */
  translate: string;
}

/** The lines of a card with the look they had when a change began. */
export type SeenLines = ReadonlyMap<HTMLElement, LineLook>;

/** The lines of the card: its items, or its children where there are none. */
function linesOf({ root, card }: MorphParts): HTMLElement[] {
  const items = ownParts(root, KIND, "[data-morph-item]");
  if (items.length) return items;
  return ([...card.children] as HTMLElement[]).filter((child) => !child.hasAttribute("data-morph-room"));
}

/** Reads how each line of the card is seen now. */
export const readLines = (parts: MorphParts): SeenLines =>
  new Map(linesOf(parts).map((line) => [line, lookOf(line)]));

/** Lets the lines arrive one after the other. Returns when the last one is there, in ms. */
export function playLinesIn(flight: Flight, parts: MorphParts, seen: SeenLines): number {
  const middle = parts.shape.getBoundingClientRect();
  let longest = 0;
  linesOf(parts).forEach((line, i) => {
    const from = seen.get(line) ?? { opacity: "0", translate: startOf(parts, line, middle) };
    const wait = FIRST_LINE + NEXT_LINE * i;
    longest = wait + MOVE_IN;
    const fade = [{ opacity: Number(from.opacity) }, { opacity: 1 }];
    flight.play(line, fade, { duration: FADE_IN, easing: SMOOTH }, wait);
    const move = [{ translate: from.translate }, { translate: "0px" }];
    flight.play(line, move, { duration: MOVE_IN, easing: HOP }, wait);
  });
  return longest;
}

/** Sends all lines back to where they came from, at once. */
export function playLinesOut(flight: Flight, parts: MorphParts, seen: SeenLines): void {
  const middle = parts.shape.getBoundingClientRect();
  for (const [line, { opacity, translate }] of seen) {
    const frames = [
      { opacity: Number(opacity), translate },
      { opacity: 0, translate: startOf(parts, line, middle) },
    ];
    flight.play(line, frames, { duration: FADE_OUT, easing: SMOOTH });
  }
}

/** Finds what gets the focus in a card: the first control that can be seen, or the card itself. */
export function firstControl({ card }: MorphParts): HTMLElement {
  const controls = [...card.querySelectorAll<HTMLElement>(CONTROLS)];
  return controls.find((control) => control.checkVisibility?.({ visibilityProperty: true }) ?? true) ?? card;
}

/** Reads opacity and place of a line as they are drawn now. */
function lookOf(line: HTMLElement): LineLook {
  const { opacity, translate } = getComputedStyle(line);
  return { opacity, translate: translate === "none" ? "0px" : translate };
}

/** Where a line comes from: from behind the photo, without one from the middle of the shape. */
function startOf({ root, photo }: MorphParts, line: HTMLElement, middle: DOMRect): string {
  if (photo) return `${-36 * directionOf(root)}px`;
  const box = line.getBoundingClientRect();
  const x = (middle.left + middle.width / 2 - box.left - box.width / 2) * 0.25;
  const y = (middle.top + middle.height / 2 - box.top - box.height / 2) * 0.5;
  return `${px(clamp(x, -24, 24))} ${px(clamp(y, -16, 16))}`;
}
