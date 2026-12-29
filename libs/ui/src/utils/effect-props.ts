// The props every attachable effect shares (`BorderBeam`, `Aurora`, `DotMatrix`, `GlowLine`).
import type { EffectLook, EffectMotion, EffectOptions, EffectPalette, EffectStatus } from "@rivetjs/cdk/effects";
import type { VoiceSource } from "@rivetjs/cdk/voice";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

export interface EffectProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /**
   * How the light is drawn: soft, as fine dots, as square pixels, or by your own function
   * `(strength, x, y, time) => opacity` (strength and opacity 0–1, `x` / `y` in cells, `time` in seconds).
   *
   * @default "dither"
   */
  look?: EffectLook;
  /**
   * Colours: a named palette, or your own CSS colours in order. The last one runs back into the first.
   *
   * @default "spectrum"
   */
  palette?: EffectPalette;
  /** What moves the light. `"voice"` follows `voice`. */
  motion?: EffectMotion;
  /**
   * `"thinking"` sweeps from side to side; `"success"` and `"error"` tint the light, then let it fade out. The colour is
   * never the only sign: say the result in text too.
   *
   * @default "active"
   */
  status?: EffectStatus;
  /** Reach of the light into the box, as a factor. @default 1 */
  size?: number;
  /** Speed factor. @default 1 */
  speed?: number;
  /** Size factor of the dots and pixels. @default 1 */
  dotSize?: number;
  /** Fades the light in and out. @default true */
  isActive?: boolean;
  /** Holds the motion where it is. @default false */
  isPaused?: boolean;
  /** Level to follow, from `@rivetjs/cdk/voice` (`followStream`, `followElement`, `simulateVoice`). */
  voice?: VoiceSource;
  class?: string;
}

export const EFFECT_KEYS = ["look", "palette", "motion", "status", "size", "speed", "dotSize", "isActive", "isPaused", "voice"] as const;

/** Reads every option (tracked when a prop is live). */
export const effectOptions = (props: Pick<EffectProps, (typeof EFFECT_KEYS)[number]>, motion: EffectMotion): EffectOptions => ({
  look: props.look,
  palette: props.palette,
  motion: props.motion ?? motion,
  status: props.status,
  size: props.size,
  speed: props.speed,
  dotSize: props.dotSize,
  isActive: props.isActive,
  isPaused: props.isPaused,
  voice: props.voice,
});
