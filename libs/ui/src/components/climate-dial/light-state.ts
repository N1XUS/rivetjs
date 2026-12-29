import { clamp } from "@rivetjs/cdk/gestures";
import { signal, untrack } from "@rivetjs/reactivity";

import type { ClimateMode } from "./context.ts";
import type { Temperature } from "./temperature.ts";

/** The green slows down and stands still, `[milliseconds, speed]`: at rest nothing is drawn. */
const CALM = [
  [0, 0.6],
  [2600, 0.4],
  [3600, 0.24],
  [4600, 0.12],
  [5600, 0.05],
  [6400, 0],
] as const;

/** How the light behind the thermostat looks right now. */
export interface LightState {
  /** 0.5 to 1: the further the room is away, the stronger. */
  strength: () => number;
  /** How fast the green light moves. Zero is standing still. */
  speed: () => number;
  /** Calms the green light down after the room has become right. */
  follow: (mode: ClimateMode) => void;
  /** Forgets the steps that were still to come. */
  destroy: () => void;
}

/** The strength and the speed of the light, out of the temperatures. */
export function createLightState({ mode, room, wanted }: Temperature): LightState {
  const speed = signal(0);
  let steps: ReturnType<typeof setTimeout>[] = [];
  let last = untrack(mode);

  return {
    strength: () => Math.round(clamp(0.5 + Math.abs(wanted() - room()) / 10, 0, 1) * 20) / 20,
    speed,
    follow(now) {
      if (now === last) return;
      last = now;
      steps.forEach(clearTimeout);
      steps = now === "hold" ? CALM.map(([after, value]) => setTimeout(() => speed.set(value), after)) : [];
    },
    destroy: () => steps.forEach(clearTimeout),
  } satisfies LightState;
}
