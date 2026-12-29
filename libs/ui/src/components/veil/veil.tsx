import { drawVeil, stopEffect, type EffectLook, type VeilFade } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { veilVariants } from "../../../styles/src/components/veil/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = veilVariants();

/** Props of the field of colours that fills the box it stands in. */
interface VeilRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /**
   * The colours in order, any that CSS knows. The last one runs back into the first.
   *
   * @default orange, pink, violet, blue
   */
  colors?: readonly string[];
  /**
   * How the colour is drawn: soft, as fine dots, as square pixels, or by your own function
   * `(strength, x, y, time) => opacity` (strength and opacity 0–1, `x` / `y` in cells, `time` in seconds).
   *
   * @default "glow"
   */
  look?: EffectLook;
  /** How fast the field moves: `2` is twice as fast. @default 1 */
  speed?: number;
  /** How strong the colour is, 0–1. Lower it when text sits on the coloured side. @default 1 */
  intensity?: number;
  /**
   * The side that stays clear for text. `"start"` and `"end"` follow the text direction; in a box narrower than 640 px they
   * keep the top clear instead. `"none"` fills the whole box.
   *
   * @default "start"
   */
  fade?: VeilFade;
  /** Lets the pointer bend the field and light it a little, like warm air. @default true */
  isInteractive?: boolean;
  /** Holds the motion where it is. @default false */
  isPaused?: boolean;
  /** Fades the field in and out. @default true */
  isActive?: boolean;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * A slow field of your own colours behind the content of a box, for a hero or a card. One side stays clear
 * for text.
 */
const VeilRoot = (props: VeilRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "colors",
    "look",
    "speed",
    "intensity",
    "fade",
    "isInteractive",
    "isPaused",
    "isActive",
    "ref",
  ]);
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
      ref={(element) => {
        bindRef(element, layer as never);
        bindRef(element, local.ref as never);
      }}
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
