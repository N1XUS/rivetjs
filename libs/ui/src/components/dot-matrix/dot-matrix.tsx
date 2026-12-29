import { drawEffect, dotsField, stopEffect, type EffectMotion } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { dotMatrixVariants } from "../../../styles/src/components/dot-matrix/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { EFFECT_KEYS, effectOptions, type EffectProps } from "../../utils/effect-props.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = dotMatrixVariants();

/** Props of the mound of dots at the bottom of the box it stands in. */
interface DotMatrixRootProps extends EffectProps {
  /**
   * What moves the dots. `"voice"`: the mound rises and widens with `voice`, without it it breathes quietly.
   * `"pulse"`: it swells and falls. `"rotate"`: it wanders from side to side. `"none"`: it stays at one
   * height.
   *
   * @default "voice"
   */
  motion?: EffectMotion;
  /** How high the mound reaches: `2` is twice as high. @default 1 */
  size?: number;
}

/** A mound of small dots at the bottom of a box, behind its content, that rises and widens with a voice. */
const DotMatrixRoot = (props: DotMatrixRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref", ...EFFECT_KEYS]);
  const layer = createRef<HTMLDivElement>();
  clientEffect(
    () => {
      const element = layer();
      if (element) drawEffect(element, dotsField, effectOptions(local, "voice"));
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
      data-motion={local.motion ?? "voice"}
      data-paused={local.isPaused ? "true" : undefined}
      data-slot="dot-matrix"
      data-status={local.status}
    />
  );
};

export { DotMatrixRoot };
export type { DotMatrixRootProps };
