import type { SpringValue } from "../../gestures/index.tsx";
import { attachHomeTurn } from "../turn.ts";
import type { HomeTurn } from "../turn.ts";
import type { HomeZoom } from "../zoom/types.ts";
import type { HouseModel } from "./model.ts";
import { createHouseMotion } from "./motion.ts";
import type { HouseMotion } from "./motion.ts";
import type { HomeHouseOptions } from "./types.ts";
import { attachHouseZoom } from "./zoom.ts";

/** Everything the one camera of a house follows from. */
export interface HouseCamera {
  /** The floor, the rooms and how far the floors are apart. */
  readonly motion: HouseMotion;
  /** Standing up and turning, by a finger or a key. */
  readonly turning: HomeTurn;
  /** How close the house was brought. */
  readonly closer: HomeZoom;
  /** Whether something of it moves or is held. Then nobody can press a room. */
  isMoving(): boolean;
  /** Stops everything and lets go of the root. */
  destroy(): void;
}

/** Attaches the camera of a house to its root. `wake` asks for another picture. */
export function attachHouseCamera(
  root: HTMLElement,
  house: HouseModel,
  options: HomeHouseOptions,
  wake: () => void,
): HouseCamera {
  const motion = createHouseMotion(house, options);
  const turning = attachHomeTurn(root, options, {
    shouldStand: () => !!options.is3d || motion.isWhole(),
    wake,
    isTaken: () => closer.isHeld || closer.goal > 1.01,
  });
  const closer = attachHouseZoom(root, options, { wake, onGrab: turning.cancel });

  /** All springs, those of the rooms too. */
  const springs = (): SpringValue[] => {
    const { floor, apart, rooms } = motion;
    return [floor, apart, turning.stand, turning.turn, ...closer.springs, ...rooms.all()];
  };

  const camera: HouseCamera = {
    motion,
    turning,
    closer,
    isMoving: () => motion.isPulled || closer.isHeld || springs().some((spring) => spring.isMoving),
    destroy() {
      closer.destroy();
      turning.destroy();
      for (const spring of springs()) spring.stop();
    },
  };
  return camera;
}
