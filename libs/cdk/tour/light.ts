import { clamp } from "../gestures/index.tsx";
import type { Size, TourLight } from "./place.ts";
import { createTravel, mix } from "./travel.ts";
import type { Travel } from "./travel.ts";

const PACE = { stiffness: 170, damping: 24 };
/** The first light comes from so far around its target. */
const OPEN = 240;
/** The dark reaches only so far past the window. */
const AWAY = 60;

/** Moves the light: one box that takes the place, the size and the corners of its target. */
export const createLight = (element: HTMLElement): Travel<TourLight> =>
  createTravel<TourLight>({
    element,
    pace: PACE,
    isTogether: true,
    between: (from, to, share) => ({
      left: mix(from.left, to.left, share),
      top: mix(from.top, to.top, share),
      width: mix(from.width, to.width, share),
      height: mix(from.height, to.height, share),
      corners: from.corners.map((corner, i) => mix(corner, to.corners[i]!, share)),
    }),
    // From middle to middle.
    distance: (from, to) => [
      to.left - from.left + (to.width - from.width) / 2,
      to.top - from.top + (to.height - from.height) / 2,
    ],
    stylesAt: ({ left, top, width, height, corners }) => ({
      transform: `translate(${left}px, ${top}px)`,
      width: `${Math.max(1, width)}px`,
      height: `${Math.max(1, height)}px`,
      borderRadius: corners.map((corner) => `${Math.max(0, corner)}px`).join(" "),
    }),
  });

/** The light before the first one: so wide open that it closes in on its target. */
export const openLight = ({ left, top, width, height, corners }: TourLight): TourLight => ({
  left: left - OPEN,
  top: top - OPEN,
  width: width + 2 * OPEN,
  height: height + 2 * OPEN,
  corners: corners.map((corner) => corner + OPEN),
});

/** Keeps the light of a target that is scrolled away just out of the window. */
export const keepNear = (light: TourLight, window: Size): TourLight => ({
  ...light,
  left: clamp(light.left, -light.width - AWAY, window.width + AWAY),
  top: clamp(light.top, -light.height - AWAY, window.height + AWAY),
});
