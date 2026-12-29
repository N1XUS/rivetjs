import { springValue } from "../gestures/index.tsx";
import type { SensorParts } from "./parts.ts";

/** Water comes slowly and swings a little. */
const RISE = { stiffness: 26, damping: 8 };
/** It takes even longer to go. */
const SINK = { stiffness: 14, damping: 8 };
/** How long the waves move before they lie down, in milliseconds. */
const WAVES = 2600;
/** Water sinks a little further than its height, in percent: the last of it goes quickly. */
const DEPTH = 103;

/** Lets one wave run sideways and lie down. The second one runs against the first. */
const startWave = (wave: HTMLElement, place: number): Animation => {
  const isBack = place % 2 === 1;
  const [start, middle, end] = isBack ? ["-50%", "-42%", "0%"] : ["0%", "-8%", "-50%"];
  return wave.animate(
    [
      { transform: `translateX(${start}) scaleY(0)`, easing: "ease-out" },
      { transform: `translateX(${middle}) scaleY(1)`, offset: 0.12, easing: "cubic-bezier(.2, .5, .4, 1)" },
      { transform: `translateX(${end}) scaleY(0)` },
    ],
    { duration: WAVES },
  );
};

/** The water of an alarm: it rises in the tile and sinks again. */
export function createWater(parts: SensorParts, isFlooded: boolean) {
  let waves: Animation[] = [];
  const level = springValue(isFlooded ? 1 : 0, {
    precision: 0.004,
    pose(now) {
      const water = parts.find("water");
      return water ? [[water, { transform: `translateY(${((1 - now) * DEPTH).toFixed(2)}%)` }]] : [];
    },
  });
  /** Takes the waves away, wherever they are. */
  const stopWaves = (): void => {
    for (const wave of waves) wave.cancel();
    waves = [];
  };

  return {
    /** Lets the water come or go, with waves while it moves. */
    flood(isComing: boolean): void {
      stopWaves();
      level.to(isComing ? 1 : 0, isComing ? RISE : SINK);
      if (level.isMoving) waves = parts.waves.map(startWave);
    },
    /** Stops the water where it is. */
    destroy(): void {
      level.stop();
      stopWaves();
    },
  };
}
