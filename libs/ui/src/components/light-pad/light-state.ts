import { deviceFace, wantedOf } from "@rivetjs/cdk/device";
import type { DeviceFace } from "@rivetjs/cdk/device";
import type { LightValue } from "@rivetjs/cdk/light-tone";
import { computed, signal, untrack } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";

const WARM_WHITE: LightValue = { tone: { kind: "white", kelvin: 2700 }, brightness: 1 };
/** For a lamp that was off from the start, so nobody knows how bright it should be. */
const FIRST_BRIGHTNESS = 0.7;

/** The props that say which light is on and what became of the last change. */
export interface LightProps {
  /** The light that is on, an accessor or a two-way Signal. Without `brightness` there is no slider for it. */
  value?: Given<LightValue>;
  /** The light to start with when the pad holds it. @default warm white */
  defaultValue?: LightValue;
  /** What the lamp was asked for and has not done yet. The pad stands on it, pale. */
  asked?: LightValue | (() => LightValue | undefined);
  /** The lamp did not answer. The pad stands on `value` and offers another try. */
  isUnanswered?: boolean | (() => boolean);
  /** Called with every step of the finger, many times a second. */
  onChange?: (light: LightValue) => void;
}

/** The light of the pad in one place, with a way to change it. */
export interface LightState {
  /** The light the pad stands on: what was asked, else what is true. */
  light: () => LightValue;
  /** How sure the pad is of that light, which CSS makes pale or not. */
  face: () => DeviceFace;
  /** Whether the kind of light has changed once, so that the parts may move. */
  isKindChanged: () => boolean;
  /** Sets another light here and in the Signal of the app. */
  put: (light: LightValue) => void;
}

/** Creates the light, held by the app when it passes `value` and by the pad otherwise. */
export function createLightState(props: LightProps): LightState {
  const own = signal(untrack(() => props.defaultValue ?? WARM_WHITE));
  const isKindChanged = signal(false);
  let lastBrightness = FIRST_BRIGHTNESS;

  /** Reads what the lamp does, what it was asked for, and whether it answered. */
  const device = () => ({
    value: readGiven(props.value) ?? own(),
    asked: readGiven(props.asked),
    isUnanswered: readGiven(props.isUnanswered),
  });
  const light = computed((): LightValue => wantedOf(device()));
  const face = computed(() => deviceFace(device()));

  /** Brings the brightness back when somebody picks a color for a lamp that is off: they want to see it. */
  const withBrightness = (wish: LightValue, now: LightValue): LightValue =>
    wish.brightness === 0 && wish.tone !== now.tone ? { ...wish, brightness: lastBrightness } : wish;

  const state: LightState = {
    light,
    face,
    isKindChanged,
    put(wish) {
      const now = untrack(light);
      if (now.brightness) lastBrightness = now.brightness;
      const next = withBrightness(wish, now);
      if (now.tone.kind !== next.tone.kind) isKindChanged.set(true);

      storeGiven(
        untrack(() => props.value),
        own,
        next,
      );
      props.onChange?.(next);
    },
  };
  return state;
}
