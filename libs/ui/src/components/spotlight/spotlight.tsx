// Spotlight: a coloured trail behind the pointer, under the content of a box. Spec:
// docs/design/specs/2026-12-23-voice-components-design.md.
// - A layer for any box, like `BorderBeam`: it fills its parent behind the content (`:has(> .effect)`, effect.css). Scrolling
//   into view only attaches the pointer listeners (`drawSpotlight` of `@rivetjs/cdk/effects`); the canvas appears with the
//   first pointer and the loop stops when the trail has cooled. Reduced motion: no trail.
import { drawSpotlight, stopEffect, type EffectLook, type EffectPalette } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { spotlightVariants } from "../../../styles/src/components/spotlight/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = spotlightVariants();

interface SpotlightRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /**
   * How the trail is drawn: soft, as fine dots, as square pixels, or by your own function
   * `(strength, x, y, time) => opacity` (strength and opacity 0–1, `x` / `y` in cells, `time` in seconds).
   *
   * @default "glow"
   */
  look?: EffectLook;
  /**
   * Colours: a named palette, or your own CSS colours in order. The last one runs back into the first.
   *
   * @default "spectrum"
   */
  palette?: EffectPalette;
  /** Width of the trail, as a factor. @default 1 */
  size?: number;
  /** Strength of the colour, 0–1. Lower it when small or muted text sits in the box. @default 0.6 */
  intensity?: number;
  class?: string;
}

const SpotlightRoot = (props: SpotlightRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "look", "palette", "size", "intensity"]);
  const layer = createRef<HTMLDivElement>();
  clientEffect(
    () => {
      const element = layer();
      if (element) drawSpotlight(element, { look: local.look, palette: local.palette, size: local.size, intensity: local.intensity });
    },
    { when: "visible" },
  );
  onCleanup(() => {
    const element = layer();
    if (element) stopEffect(element);
  });
  return <div {...rest} ref={layer} aria-hidden="true" class={composeSlotClassName(SLOTS.base, local.class)} data-slot="spotlight" />;
};

export { SpotlightRoot };
export type { SpotlightRootProps };
