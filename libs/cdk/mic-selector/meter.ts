import { untrack } from "@rivetjs/reactivity";

import { prefersStill, startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import type { VoiceSource } from "../voice/index.ts";

/** What a level meter says to a screen reader. */
export interface MicMeterOptions {
  /** What a screen reader hears while the input is too loud. @default "Too loud" */
  clippingText?: string;
  /** What a screen reader hears for the level, 0 to 100. @default "42%" */
  valueText?: (percent: number) => string;
}

/** How long the "too loud" mark stays after the last overload, in ms. */
const CLIP_HOLD = 1200;
/** Level from which the input counts as too loud. */
const CLIP_LEVEL = 0.98;
/** Shown level below which no segment is lit. */
const FAINT = 0.02;
/** Milliseconds between two values for a screen reader. */
const SAY_INTERVAL = 200;
/** Milliseconds between two pictures. */
const DRAW_INTERVAL = 33;
/** The same for a visitor who wants less motion. */
const STILL_INTERVAL = 200;

/**
 * Draws the level into `element` (`role="meter"`): its `[data-segment]` children get `data-on`, `aria-valuenow` follows five
 * times a second, `data-clipping` marks an input that is too loud. Sleeps in silence, off screen and in a hidden tab;
 * `wakeMicMeter` starts it again. Returns the stopper.
 */
export function drawMicMeter(
  element: HTMLElement,
  voice: VoiceSource,
  isLive: () => boolean,
  options: MicMeterOptions = {},
): () => void {
  const segments = segmentsOf(element);
  let shown = 0;
  let lit = 0;
  let clippedAt = -Infinity;
  let saidAt = 0;

  /** Lights as many segments as the shown level asks for. Touches only those that change. */
  const light = (): void => {
    const next = shown < FAINT ? 0 : Math.min(segments.length, Math.ceil(shown * segments.length));
    if (next === lit) return;
    for (let i = Math.min(next, lit); i < Math.max(next, lit); i++)
      segments[i]!.toggleAttribute("data-on", i < next);
    lit = next;
  };

  startDrawing(element, {
    interval: prefersStill() ? STILL_INTERVAL : DRAW_INTERVAL,
    draw() {
      const now = performance.now();
      const isHeard = untrack(isLive);
      const level = isHeard ? Math.min(1, Math.max(0, voice().level)) : 0;
      // Up at once, down slowly: a peak stays long enough to be seen.
      shown += (level - shown) * (level > shown ? 0.65 : 0.2);
      if (level >= CLIP_LEVEL) clippedAt = now;
      light();
      const isDone = !isHeard && lit === 0;
      if (now - saidAt >= SAY_INTERVAL || isDone) {
        saidAt = now;
        say(element, isDone ? 0 : Math.round(shown * 100), isHeard && now - clippedAt < CLIP_HOLD, options);
      }
      return !isDone;
    },
    resize() {},
  });
  return () => stopDrawing(element);
}

/** Finds the parts of the meter that light up, in their order. */
const segmentsOf = (element: HTMLElement): HTMLElement[] => [
  ...element.querySelectorAll<HTMLElement>("[data-segment]"),
];

/** Tells a screen reader the level, and marks an input that is too loud. */
function say(element: HTMLElement, percent: number, isClipping: boolean, options: MicMeterOptions): void {
  const text = isClipping
    ? (options.clippingText ?? "Too loud")
    : (options.valueText?.(percent) ?? `${percent}%`);
  element.setAttribute("aria-valuenow", String(percent));
  element.setAttribute("aria-valuetext", text);
  if (isClipping !== element.hasAttribute("data-clipping"))
    element.toggleAttribute("data-clipping", isClipping);
}

/** Draws again after the source changed (unmuted, a stream opened). */
export const wakeMicMeter = (element: Element): void => wakeDrawing(element);
