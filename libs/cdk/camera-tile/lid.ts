import { springValue } from "../gestures/index.tsx";
import type { CameraParts } from "./parts.ts";
import type { CameraTileOptions } from "./types.ts";

const CLOSE = { stiffness: 190, damping: 28 };
const OPEN = { stiffness: 260, damping: 34 };

/** The circle the lid grows out of, measured before it moves. */
interface Origin {
  /** Middle of the circle from the left edge of the picture, in percent. */
  x: number;
  /** Middle of the circle from the top edge of the picture, in percent. */
  y: number;
  /** Pixels at which the circle covers all of the picture. */
  radius: number;
}

/** The lid over the picture. It closes when it is asked for, and hides the picture once the camera is covered. */
export function createLid(parts: CameraParts, options: CameraTileOptions, onClose: () => void) {
  let isCovered = options.isCovered ?? false;
  let isDown = options.isLidDown ?? isCovered;
  let origin: Origin = { x: 82, y: 112, radius: 1 };

  const spring = springValue(isDown ? 1 : 0, {
    precision: 0.004,
    pose(share) {
      const { lid } = parts;
      if (!lid) return [];
      const radius = (Math.max(0, share) * origin.radius).toFixed(1);
      const circle = `circle(${radius}px at ${origin.x.toFixed(2)}% ${origin.y.toFixed(2)}%)`;
      return [
        [lid, { clipPath: share >= 1 ? "none" : circle, visibility: share > 0.002 ? "visible" : "hidden" }],
      ];
    },
  });

  /** Finds the button that covers, from which the lid comes and to which it goes. */
  const measureOrigin = (): void => {
    const { coverButton, view } = parts;
    if (!view) return;
    const box = view.getBoundingClientRect();
    const button = (coverButton ?? view).getBoundingClientRect();
    const x = button.left + button.width / 2 - box.left;
    const y = Math.max(box.height * 1.12, button.top - box.top);
    origin = {
      x: (x / (box.width || 1)) * 100,
      y: (y / (box.height || 1)) * 100,
      radius: Math.hypot(Math.max(x, box.width - x), y) + 2,
    };
  };

  /** Hides the picture and all that says something about it, or shows them again. */
  const hidePicture = (isHidden: boolean): void => {
    for (const element of [parts.picture, ...parts.coverHides])
      if (element) element.style.visibility = isHidden ? "hidden" : "";
  };

  return {
    /** Whether nothing of the picture may be seen or read out. */
    isCovered: (): boolean => isCovered,
    /** Whether the lid is closed, or on its way there. */
    isDown: (): boolean => isDown,

    /** Follows the options: opens or closes the lid and keeps the picture from being read out. */
    refresh(): void {
      const nextCovered = options.isCovered ?? false;
      const nextDown = options.isLidDown ?? nextCovered;
      if (nextCovered === isCovered && nextDown === isDown) return;

      if (parts.picture) parts.picture.inert = nextCovered;
      if (!nextCovered) hidePicture(false);
      if (nextDown !== isDown) {
        measureOrigin();
        spring.to(nextDown ? 1 : 0, {
          ...(nextDown ? CLOSE : OPEN),
          onRest: () => hidePicture(options.isCovered ?? false),
        });
        if (nextDown) onClose();
      } else if (nextCovered && !spring.isMoving) hidePicture(true);
      isCovered = nextCovered;
      isDown = nextDown;
    },

    /** Stops the lid wherever it is on its way. */
    destroy: () => spring.stop(),
  };
}
