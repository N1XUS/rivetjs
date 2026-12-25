// Veil: a slow field of your colours behind a hero or a card. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - A layer for any box, like `BorderBeam`: it fills its parent behind the content (`:has(> .effect)`, effect.css). The server
//   renders the empty layer; `drawVeil` of `@rivetjs/cdk/effects` starts once it scrolls into view and fades in.
// - One side stays clear for text (`fade`); the pointer over the parent bends the field.
import { drawVeil, stopEffect, type EffectLook, type VeilFade } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { veilVariants } from "../../../styles/src/components/veil/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = veilVariants();

interface VeilRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** CSS colours in order; the last one runs back into the first. Default: orange, pink, violet, blue. */
  colors?: readonly string[];
  /**
   * How the colour is drawn: soft, as fine dots, as square pixels, or by your own function
   * `(strength, x, y, time) => opacity` (strength and opacity 0–1, `x` / `y` in cells, `time` in seconds).
   *
   * @default "glow"
   */
  look?: EffectLook;
  /** Speed factor. @default 1 */
  speed?: number;
  /** Strength of the colour, 0–1. Lower it when text sits on the coloured side. @default 1 */
  intensity?: number;
  /**
   * The side that stays clear for text. `"start"` and `"end"` follow the text direction; in a box narrower than 640 px they
   * keep the top clear instead. `"none"` fills the whole box.
   *
   * @default "start"
   */
  fade?: VeilFade;
  /** The pointer bends the field and lights it a little, like warm air. @default true */
  isInteractive?: boolean;
  /** Holds the field where it is. @default false */
  isPaused?: boolean;
  /** Fades the field in and out. @default true */
  isActive?: boolean;
  class?: string;
}

const VeilRoot = (props: VeilRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "colors", "look", "speed", "intensity", "fade", "isInteractive", "isPaused", "isActive"]);
  const layer = createRef<HTMLDivElement>();
  clientEffect(
    () => {
      const element = layer();
      if (!element) return;
      drawVeil(element, {
        colors: local.colors,
        look: local.look,
        speed: local.speed,
        intensity: local.intensity,
        fade: local.fade,
        isInteractive: local.isInteractive,
        isPaused: local.isPaused,
        isActive: local.isActive,
      });
    },
    { when: "visible" },
  );
  onCleanup(() => {
    const element = layer();
    if (element) stopEffect(element);
  });
  return (
    <div
      {...rest}
      ref={layer}
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-active={local.isActive === false ? "false" : undefined}
      data-fade={local.fade ?? "start"}
      data-paused={local.isPaused ? "true" : undefined}
      data-slot="veil"
    />
  );
};

export { VeilRoot };
export type { VeilRootProps };
