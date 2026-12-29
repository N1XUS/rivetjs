import { drawSpotlight, stopEffect, type EffectLook, type EffectPalette } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { spotlightVariants } from "../../../styles/src/components/spotlight/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = spotlightVariants();

/** Props of the trail that follows the pointer over the box it stands in. */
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
  /** How wide the trail is: `2` is twice as wide. @default 1 */
  size?: number;
  /** How strong the colour is, 0–1. Lower it when small or muted text sits in the box. @default 0.6 */
  intensity?: number;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * A trail of colour behind the pointer, under the content of a box. It fades when the pointer rests or
 * leaves.
 */
const SpotlightRoot = (props: SpotlightRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "look", "palette", "size", "intensity", "ref"]);
  const layer = createRef<HTMLDivElement>();
  clientEffect(
    () => {
      const element = layer();
      if (element)
        drawSpotlight(element, {
          look: local.look,
          palette: local.palette,
          size: local.size,
          intensity: local.intensity,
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
      ref={(element) => {
        bindRef(element, layer as never);
        bindRef(element, local.ref as never);
      }}
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="spotlight"
    />
  );
};

export { SpotlightRoot };
export type { SpotlightRootProps };
