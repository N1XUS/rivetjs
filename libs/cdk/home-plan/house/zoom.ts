import { attachHomeZoom } from "../zoom/attach.ts";
import type { HomeZoom, HomeZoomOptions } from "../zoom/types.ts";
import type { HomeHouseOptions } from "./types.ts";

/** What the zoom does with the house around it. */
interface HouseZoomHost extends Pick<HomeZoomOptions, "onGrab"> {
  /** Draws again, because the house has come closer. */
  wake(): void;
}

/** Lets the house be brought closer, and tells the page and the app how close it is. */
export function attachHouseZoom(root: HTMLElement, options: HomeHouseOptions, host: HouseZoomHost): HomeZoom {
  let told = 1;
  const closer = attachHomeZoom(root, {
    isOn: () => !!options.isZoomable,
    onGrab: host.onGrab,
    onSmall() {
      if (!options.room) return false;
      options.onRoom?.(null);
      return true;
    },
    onChange() {
      const isZoomed = closer.goal > 1.01;
      if (isZoomed !== (root.dataset.zoomed !== undefined)) root.toggleAttribute("data-zoomed", isZoomed);
      if (closer.goal !== told) options.onZoom?.((told = closer.goal));
      host.wake();
    },
  });
  return closer;
}
