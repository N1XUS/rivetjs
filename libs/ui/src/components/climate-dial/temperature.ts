import { deviceFace, wantedOf } from "@rivetjs/cdk/device";
import type { DeviceFace } from "@rivetjs/cdk/device";
import { computed, signal, untrack } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { ClimateMode } from "./context.ts";
import type { OwnProps } from "./root-props.ts";

/** A room this close to what is asked for is right. */
const RIGHT = 0.06;
/** Keeps a value that stands on a step there, although 0.1 is never exact. */
const ROUNDING = 1e-6;

/** The temperatures of a thermostat and what follows from them. Everything is tracked. */
export interface Temperature {
  /** The lowest temperature that can be asked for. */
  min: () => number;
  /** The highest temperature that can be asked for. */
  max: () => number;
  /** Degrees from one stop to the next. */
  step: () => number;
  /** What is asked for: `asked`, or what is set. */
  wanted: () => number;
  /** The temperature of the room, or what is asked for when nobody knows it. */
  room: () => number;
  /** Whether what is asked is true, on its way or without an answer. */
  face: () => DeviceFace;
  /** Whether the room has to become warmer, cooler or stay. */
  mode: () => ClimateMode;
  /** Stores a new value where the value lives: here or in the Signal of the app. */
  store: (next: number) => void;
  /** The value that lies so many steps away. Not tracked. */
  stepsAway: (by: number) => number;
}

/** Tells what a thermostat does about a gap between asked and room. */
const modeOf = (gap: number): ClimateMode => {
  if (gap > RIGHT) return "heat";
  return gap < -RIGHT ? "cool" : "hold";
};

/** Works out what is asked for, what the room has and what to do about it. */
export function createTemperature(props: OwnProps): Temperature {
  const own = signal(untrack(() => props.defaultValue ?? 21));
  /** The device as cdk wants it: what is true, asked and unanswered. */
  const state = () => ({
    value: readGiven(props.value) ?? own(),
    asked: readGiven(props.asked),
    isUnanswered: readGiven(props.isUnanswered),
  });
  /** The lowest temperature that can be asked for. */
  const min = (): number => props.min ?? 10;
  /** Degrees from one stop to the next. */
  const step = (): number => props.step ?? 0.5;
  const wanted = computed((): number => wantedOf(state()));
  const face = computed(() => deviceFace(state()));
  /** The temperature of the room, or what is asked for when nobody knows it. */
  const room = (): number => readGiven(props.room) ?? wanted();

  return {
    min,
    max: () => props.max ?? 30,
    step,
    wanted,
    room,
    face,
    mode: computed(() => modeOf(wanted() - room())),
    store: (next) =>
      storeGiven(
        untrack(() => props.value),
        own,
        next,
      ),
    stepsAway(by) {
      const [lowest, size, value] = untrack(() => [min(), step(), wanted()]);
      const steps = (value - lowest) / size;
      // Off the steps: the first one goes to the next of them, as the buttons do.
      const nearest = by > 0 ? Math.floor(steps + ROUNDING) : Math.ceil(steps - ROUNDING);
      return Number((lowest + (nearest + by) * size).toFixed(10));
    },
  } satisfies Temperature;
}
