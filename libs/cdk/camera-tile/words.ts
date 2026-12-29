import { setText } from "../gestures/index.tsx";
import { stopTextSwap, swapText } from "../text-transition/index.tsx";
import type { CameraParts } from "./parts.ts";
import type { CameraEvent } from "./track.ts";
import type { CameraWords } from "./types.ts";

/** Writes what the tile says: the corner of the picture, the caption, and the slider for screen readers. */
export function createWords(parts: CameraParts) {
  return {
    /** Writes the words for a moment, letter by letter when nobody is moving. */
    write({ tag: text, text: spoken }: CameraWords, isMoving: boolean): void {
      const { slider, tag } = parts;
      if (tag && isMoving) {
        stopTextSwap(tag);
        setText(tag, text);
      } else if (tag) swapText(tag, text, { animation: "status" });
      if (slider && slider.getAttribute("aria-valuetext") !== spoken)
        slider.setAttribute("aria-valuetext", spoken);
    },

    /** Shows what the event was. The text stays while the caption fades out. */
    showCaption(event: CameraEvent | undefined): void {
      const { caption, captionText } = parts;
      if (captionText && event?.text) setText(captionText, event.text);
      caption?.toggleAttribute("data-shown", !!event?.text);
    },

    /** Ends the words in the corner that are still changing. */
    destroy(): void {
      if (parts.tag) stopTextSwap(parts.tag);
    },
  };
}
