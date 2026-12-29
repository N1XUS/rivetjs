import { drawEffect, lineField, stopEffect, type EffectMotion } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { glowLineVariants } from "../../../styles/src/components/glow-line/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { EFFECT_KEYS, effectOptions, type EffectProps } from "../../utils/effect-props.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = glowLineVariants();

/** Props of the bright line on the bottom edge of the box it stands in. */
interface GlowLineRootProps extends EffectProps {
  /**
   * What moves the light. `"rotate"`: it travels from side to side. `"pulse"`: it swells and falls in the
   * middle. `"voice"`: it widens and brightens with `voice`. `"none"`: it stays still in the middle.
   *
   * @default "rotate"
   */
  motion?: EffectMotion;
  /** How high the halo reaches: `2` is twice as high. @default 1 */
  size?: number;
}

/**
 * A bright line with a soft halo on the bottom edge of a box, behind its content, for short work or a voice.
 */
const GlowLineRoot = (props: GlowLineRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref", ...EFFECT_KEYS]);
  const layer = createRef<HTMLDivElement>();
  clientEffect(
    () => {
      const element = layer();
      if (element) drawEffect(element, lineField, effectOptions(local, "rotate"));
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
      data-motion={local.motion ?? "rotate"}
      data-paused={local.isPaused ? "true" : undefined}
      data-slot="glow-line"
      data-status={local.status}
    />
  );
};

export { GlowLineRoot };
export type { GlowLineRootProps };
