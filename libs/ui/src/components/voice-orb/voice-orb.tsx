import {
  drawEffect,
  orbField,
  stopEffect,
  type EffectLook,
  type EffectPalette,
  type EffectPalettes,
  type OrbState,
} from "@rivetjs/cdk/effects";
import type { OrbFigureController, OrbShape } from "@rivetjs/cdk/effects/orb-shapes";
import type { VoiceSource } from "@rivetjs/cdk/voice";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { voiceOrbVariants } from "../../../styles/src/components/voice-orb/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = voiceOrbVariants();

const LABELS: Record<OrbState, string> = {
  idle: "Assistant is ready",
  listening: "Assistant is listening",
  thinking: "Assistant is thinking",
  speaking: "Assistant is speaking",
  ended: "Call ended",
};

/** Props of the orb, together with everything a `div` takes. */
interface VoiceOrbRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /**
   * What the call is doing. `"listening"` and `"speaking"` follow `voice`; `"ended"` calms down to a quiet, smaller ring.
   *
   * @default "idle"
   */
  state?: OrbState;
  /** Width and height in px (writes `--voice-orb-size`). @default 240 */
  size?: number;
  /** Level to follow, from `@rivetjs/cdk/voice`: the microphone while listening, the answer while speaking. */
  voice?: VoiceSource;
  /**
   * How the light is drawn: soft, as fine dots, as square pixels, or by your own function
   * `(strength, x, y, time) => opacity`.
   *
   * @default "dither"
   */
  look?: EffectLook;
  /**
   * Colours: a named palette, your own CSS colours in order, or `{ dark, light }` with one list per theme. It wins over the
   * colours of `shape`.
   *
   * @default "spectrum"
   */
  palette?: EffectPalette | EffectPalettes;
  /**
   * What the light draws: `"circle"`, `"smile"`, `"sad"`, `"heart"`, `"star"`, `"triangle"`, `"bolt"`,
   * `"check"`, any SVG (a whole file, some of its elements, or the `d` of a path), or
   * `{ strokes, palette, move }`. A change pours over, also halfway.
   *
   * @default "circle"
   */
  shape?: OrbShape;
  /** How fast the light moves, as a factor. @default 1 */
  speed?: number;
  /** Holds the motion where it is. @default false */
  isPaused?: boolean;
  /** Accessible name. By default it says the state: "Assistant is speaking". */
  label?: string;
  /** The names of the states in another language. What is missing stays English. */
  labels?: Partial<Record<OrbState, string>>;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The round face of a voice call. It is an image for screen readers, whose name says what the call is doing. */
const VoiceOrbRoot = (props: VoiceOrbRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "style",
    "state",
    "size",
    "voice",
    "look",
    "palette",
    "shape",
    "speed",
    "isPaused",
    "label",
    "labels",
    "aria-label",
  ]);
  const canvas = createRef<HTMLDivElement>();
  /** Draws everything but a circle, once its code is there. */
  let figure: OrbFigureController | undefined;
  let isGone = false;
  /** Starts the drawing, or gives the running one the new values. */
  const draw = (): void => {
    const element = canvas();
    if (!element || isGone) return;
    drawEffect(element, orbField, {
      state: local.state ?? "idle",
      voice: local.voice,
      look: local.look,
      palette: local.palette ?? figure?.palette,
      speed: local.speed,
      isPaused: local.isPaused,
      figure,
    });
  };
  /** Loads the code for shapes. Until then, and when that fails, the orb is a circle. */
  const loadFigure = (): void => {
    import("@rivetjs/cdk/effects/orb-shapes").then(
      ({ createOrbFigure }) => {
        figure ??= createOrbFigure();
        untrack(() => {
          figure!.show(local.shape);
          draw();
        });
      },
      (error) => reportError(error),
    );
  };
  clientEffect(
    () => {
      const shape = local.shape;
      if (figure) figure.show(shape);
      else if (shape && shape !== "circle") loadFigure();
      draw();
    },
    { when: "visible" },
  );
  onCleanup(() => {
    isGone = true;
    const element = canvas();
    if (element) stopEffect(element);
  });
  return (
    <div
      {...rest}
      role="img"
      aria-label={
        local["aria-label"] ??
        local.label ??
        local.labels?.[local.state ?? "idle"] ??
        LABELS[local.state ?? "idle"]
      }
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-paused={local.isPaused ? "true" : undefined}
      data-shape={shapeName(local.shape)}
      data-slot="voice-orb"
      data-state={local.state ?? "idle"}
      style={{
        ...(local.size === undefined ? {} : { "--voice-orb-size": `${local.size}px` }),
        ...styleOf(local.style),
      }}
    >
      <div ref={canvas} class={SLOTS.canvas()} data-slot="voice-orb-canvas" />
    </div>
  );
};

/** The name of a shape for styles, `"custom"` for a drawing of the app. */
const shapeName = (shape: OrbShape | undefined): string | undefined => {
  if (shape === undefined) return undefined;
  return typeof shape === "string" && /^[a-z]+$/.test(shape) ? shape : "custom";
};

export { VoiceOrbRoot };
export type { OrbShape, VoiceOrbRootProps };
