import { clamp } from "../gestures/index.tsx";
import type { CameraParts } from "./parts.ts";
import type { CameraTileOptions } from "./types.ts";

/** Turns moments into places on the track and back. A place is a share of the track, and 1 is now. */
export interface Timeline {
  /** Pixels from one end of the track to the other, as last measured. */
  width: number;
  /** Measures the track again. Without one the picture counts, which a finger goes over as well. */
  measure(): void;
  /** The moment at a place, in milliseconds since 1970. */
  momentAt(share: number): number;
  /** The place of a moment, kept between the ends of the track. */
  placeOf(at: number): number;
  /** How much time lies under this many pixels. */
  timeIn(pixels: number): number;
}

/** Creates the scale of the track, from the options as they are at each call. */
export function createTimeline(root: HTMLElement, parts: CameraParts, options: CameraTileOptions): Timeline {
  const timeline: Timeline = {
    width: 1,
    measure() {
      timeline.width = (parts.track ?? parts.view ?? root).clientWidth || 1;
    },
    momentAt: (share) => options.now - (1 - share) * options.span,
    placeOf: (at) => clamp(1 - (options.now - at) / (options.span || 1), 0, 1),
    timeIn: (pixels) => (pixels / timeline.width) * options.span,
  };
  return timeline;
}
