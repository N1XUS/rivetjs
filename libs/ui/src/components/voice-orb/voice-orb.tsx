// VoiceOrb: the round face of a voice call. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - Not a layer: a square of its own with a name (`role="img"`) that follows the state. The states melt into each other; the
//   drawing is `orbField` of `@rivetjs/cdk/effects`, started when the orb scrolls into view.
// - Shapes are a module of their own, loaded with the first `shape`. Until then, and for good if it cannot load, the orb is a
//   circle; the shape grows out of it.
import { drawEffect, orbField, stopEffect, type EffectLook, type EffectPalette, type EffectPalettes, type OrbState } from "@rivetjs/cdk/effects";
import type { OrbFigureController, OrbShape } from "@rivetjs/cdk/effects/orb-shapes";
import type { VoiceSource } from "@rivetjs/cdk/voice";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { voiceOrbVariants } from "../../../styles/src/components/voice-orb/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = voiceOrbVariants();

const LABELS: Record<OrbState, string> = {
  idle: "Assistant is ready",
  listening: "Assistant is listening",
  thinking: "Assistant is thinking",
  speaking: "Assistant is speaking",
  ended: "Call ended",
};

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
   * What the light draws: `"circle"`, `"smile"`, `"sad"`, `"heart"`, `"star"`, `"triangle"`, `"bolt"`, `"check"`, any SVG (a whole
   * file, some of its elements, or the `d` of a path), or `{ strokes, palette, move }`. A change pours over, also halfway.
   *
   * @default "circle"
   */
  shape?: OrbShape;
  /** Speed factor. @default 1 */
  speed?: number;
  /** Holds the motion where it is. @default false */
  isPaused?: boolean;
  /** Accessible name. By default it says the state: "Assistant is speaking". */
  label?: string;
  class?: string;
}

const VoiceOrbRoot = (props: VoiceOrbRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style", "state", "size", "voice", "look", "palette", "shape", "speed", "isPaused", "label", "aria-label"]);
  const canvas = createRef<HTMLDivElement>();
  let figure: OrbFigureController | undefined;
  let isGone = false;
  const draw = () => {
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
  clientEffect(
    () => {
      const shape = local.shape;
      if (figure) figure.show(shape);
      else if (shape && shape !== "circle") {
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
      }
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
      aria-label={local["aria-label"] ?? local.label ?? LABELS[local.state ?? "idle"]}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-paused={local.isPaused ? "true" : undefined}
      data-shape={local.shape === undefined ? undefined : typeof local.shape === "string" && /^[a-z]+$/.test(local.shape) ? local.shape : "custom"}
      data-slot="voice-orb"
      data-state={local.state ?? "idle"}
      style={{
        ...(local.size === undefined ? {} : { "--voice-orb-size": `${local.size}px` }),
        ...((local.style as object | undefined) ?? {}),
      }}
    >
      <div ref={canvas} class={SLOTS.canvas()} data-slot="voice-orb-canvas" />
    </div>
  );
};

export { VoiceOrbRoot };
export type { OrbShape, VoiceOrbRootProps };
