import { setText } from "../gestures/index.tsx";
import { stopTextSwap, swapText } from "../text-transition/index.tsx";
import type { SensorLevel } from "./limits.ts";
import type { SensorParts, WordPlace } from "./parts.ts";
import type { SensorTileOptions } from "./types.ts";

/** Writes a level for the stylesheet, or takes it away. */
const setLevel = (element: HTMLElement | null, level: SensorLevel | undefined): void => {
  if (!element || element.getAttribute("data-level") === (level ?? null)) return;
  if (level) element.setAttribute("data-level", level);
  else element.removeAttribute("data-level");
};

/** Says what the tile stands on: in its two places, to a screen reader and to the app. */
export function createWords(
  root: HTMLElement,
  parts: SensorParts,
  input: HTMLInputElement,
  options: SensorTileOptions,
) {
  /** Writes into one place. Under a finger the same node changes, otherwise the old words leave first. */
  const write = (name: WordPlace, text: string, isCalm: boolean): void => {
    const element = parts.text(name);
    if (!element) return;
    if (isCalm) {
      // In a place of the app the words are as wide as they are.
      const hasOwnWidth = element.hasAttribute(`data-sensor-${name}`);
      return swapText(element, text, { animation: "status", hasOwnWidth });
    }
    stopTextSwap(element);
    setText(element, text);
  };

  return {
    /** Says a moment, or now for `null`. `isCalm`: nobody reads, the words may take their time. */
    say(share: number | null, isCalm: boolean): void {
      const words = share === null ? options.rest() : options.words(share);
      write("value", words.value, isCalm);
      write("note", words.note, isCalm);
      setLevel(root, words.level);
      setLevel(parts.find("note"), words.noteLevel);
      options.onView?.({ ...words, share });
      if (input.getAttribute("aria-valuetext") !== words.text)
        input.setAttribute("aria-valuetext", words.text);
    },
    /** Ends words that are still changing. */
    destroy(): void {
      for (const name of ["value", "note"] as const) {
        const element = parts.text(name);
        if (element) stopTextSwap(element);
      }
    },
  };
}
