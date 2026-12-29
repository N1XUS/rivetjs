import { letDustFall } from "../effects/sparks/index.tsx";
import { addLayer, FADE } from "./layer.ts";
import type { EffortLightOptions } from "./types.ts";

/** The dust that falls through the ground as long as the last level is chosen. */
export function createDust(ground: HTMLElement, options: EffortLightOptions) {
  let layer: HTMLElement | undefined;
  let stop: (() => void) | undefined;
  let fading: ReturnType<typeof setTimeout> | undefined;

  return {
    /** Lets the dust fall, or fade in again when it was about to end. */
    start(): void {
      clearTimeout(fading);
      layer ??= addLayer(ground, "dust");
      stop ??= letDustFall(layer, { colors: options.dustColors ?? options.colors });
      // The start of the fade has to be seen by the browser once.
      void layer.offsetWidth;
      layer.style.opacity = "1";
    },

    /** Fades the dust out and ends it once nobody sees it. */
    end(): void {
      clearTimeout(fading);
      if (!layer) return;
      layer.style.opacity = "0";
      fading = setTimeout(() => {
        stop?.();
        stop = undefined;
      }, FADE);
    },

    /** Takes the dust away at once, with its layer. */
    destroy(): void {
      clearTimeout(fading);
      stop?.();
      layer?.remove();
    },
  };
}
