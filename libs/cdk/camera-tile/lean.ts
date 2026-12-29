import { clamp, springValue } from "../gestures/index.tsx";
import type { CameraParts } from "./parts.ts";
import type { CameraBox, CameraEvent } from "./track.ts";

/** How much larger the picture gets at an event. */
const ZOOM = 0.45;
const LEAN_IN = { stiffness: 260, damping: 26 };
const LEAN_BACK = { stiffness: 380, damping: 36 };

/** Lets the picture lean in to the place where something happened, and back. */
export function createLean(parts: CameraParts) {
  /** Where the picture leans to. Kept on the way back, or it would jump. */
  let box: CameraBox | undefined;

  const spring = springValue(0, {
    precision: 0.004,
    pose(share) {
      const { frame, picture } = parts;
      if (!box || !picture) return [];
      const zoom = [picture, { transform: zoomInto(box, 1 + ZOOM * share) }] as const;
      if (!frame) return [zoom];
      const opacity = clamp(share * 1.5 - 0.3, 0, 1).toFixed(3);
      return [zoom, [frame, { opacity, transform: `scale(${(1.35 - 0.35 * share).toFixed(4)})` }]];
    },
  });

  return {
    /** Leans in to an event with a place in the picture, or back without one. */
    to(event: CameraEvent | undefined): void {
      if (!event?.box) return spring.to(0, LEAN_BACK);
      box = event.box;
      if (parts.frame) placeFrame(parts.frame, event.box);
      spring.to(1, LEAN_IN);
    },
    /** Stops the picture wherever it is on its way. */
    destroy: () => spring.stop(),
  };
}

/** Scales the picture around the middle of the box, without showing what is beyond its edges. */
function zoomInto(box: CameraBox, scale: number): string {
  /** Moves the picture by what the scale pushes out on one side. */
  const shift = (start: number, size: number): string =>
    `${(-clamp(start + size / 2, 0, 1) * (scale - 1) * 100).toFixed(3)}%`;
  return `translate(${shift(box.x, box.width)}, ${shift(box.y, box.height)}) scale(${scale.toFixed(4)})`;
}

/** Puts the frame around the place where something happened. */
const placeFrame = (frame: HTMLElement, { x, y, width, height }: CameraBox): void =>
  void Object.assign(frame.style, {
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    width: `${width * 100}%`,
    height: `${height * 100}%`,
  });
