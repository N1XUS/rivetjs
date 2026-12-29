import { animateAfter } from "../gestures/index.tsx";
import type { Flight } from "./flight.ts";
import type { MorphParts } from "./parts.ts";
import type { FadeProperty, FadingPart, Fades } from "./timings.ts";

export const SMOOTH = "cubic-bezier(.22, 1, .36, 1)";

/** The styles of each part that change beside the springs. */
const FADING: Record<FadingPart, readonly FadeProperty[]> = {
  shape: ["backgroundColor", "color", "boxShadow"],
  icon: ["opacity", "scale"],
  retry: ["opacity", "scale"],
  done: ["opacity", "scale"],
  label: ["opacity"],
  amount: ["opacity", "translate"],
  error: ["opacity", "translate"],
};

/** The styles of one part as they are seen, by name. */
type Look = Partial<Record<FadeProperty, string>>;

/** The styles of all fading parts at one moment. A part that is missing has none. */
export type Looks = Partial<Record<FadingPart, Look>>;

/** Finds the element of a fading part. */
const elementOf = (parts: MorphParts, name: FadingPart): HTMLElement | null =>
  name === "label" ? parts.richLabel() : parts[name];

/** Reads some styles of an element as they are drawn now. */
function lookOf(element: HTMLElement, properties: readonly FadeProperty[]): Look {
  const style = getComputedStyle(element);
  return Object.fromEntries(properties.map((property) => [property, style[property]]));
}

/** Reads how the fading parts look, before the status changes. */
export function readLooks(parts: MorphParts): Looks {
  const looks: Looks = {};
  for (const name of Object.keys(FADING) as FadingPart[]) {
    const element = elementOf(parts, name);
    if (element) looks[name] = lookOf(element, FADING[name]);
  }
  return looks;
}

/** Fades the parts from what was seen to what the CSS says now. Returns when the last one is over, in ms. */
export function playFades(
  flight: Flight,
  parts: MorphParts,
  seen: Looks,
  fades: Record<FadingPart, Fades>,
): number {
  let longest = 0;
  for (const name of Object.keys(FADING) as FadingPart[]) {
    const element = elementOf(parts, name);
    if (!element) continue;
    const look = lookOf(element, FADING[name]);
    for (const property of FADING[name]) {
      const [start, end] = [seen[name]![property], look[property]];
      if (start === end) continue;
      const { wait, duration, easing = SMOOTH } = fades[name][property]!;
      longest = Math.max(longest, wait + duration);
      flight.play(element, [{ [property]: start }, { [property]: end }], { duration, easing }, wait);
    }
  }
  return longest;
}

/** Fades only the colors of the shape, for a change that is made at once. */
export function playColors({ shape }: MorphParts, seen: Looks): void {
  if (typeof shape.animate !== "function") return;
  const look = lookOf(shape, FADING.shape);
  for (const property of FADING.shape) {
    const isText = property === "color";
    const frames = [{ [property]: seen.shape![property] }, { [property]: look[property] }];
    animateAfter(shape, isText ? 60 : 0, frames, { duration: isText ? 80 : 200 });
  }
}
