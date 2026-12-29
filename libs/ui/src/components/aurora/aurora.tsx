import { drawEffect, auroraField, stopEffect, type EffectMotion } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { auroraVariants } from "../../../styles/src/components/aurora/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { EFFECT_KEYS, effectOptions, type EffectProps } from "../../utils/effect-props.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = auroraVariants();

/** Props of the light that rises from the bottom edge of the box it stands in. */
interface AuroraRootProps extends EffectProps {
  /**
   * What moves the light. `"voice"`: five bands rise with `voice`, without it they breathe quietly.
   * `"pulse"`: it swells and falls. `"rotate"`: soft waves whose colours drift along the edge. `"none"`:
   * soft waves with fixed colours.
   *
   * @default "voice"
   */
  motion?: EffectMotion;
  /** How high the light reaches: `2` is twice as high. @default 1 */
  size?: number;
}

/** Light that rises from the bottom edge of a box, behind its content, for one that listens or answers. */
const AuroraRoot = (props: AuroraRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref", ...EFFECT_KEYS]);
  const layer = createRef<HTMLDivElement>();
  clientEffect(
    () => {
      const element = layer();
      if (element) drawEffect(element, auroraField, effectOptions(local, "voice"));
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
      data-slot="aurora"
      data-status={local.status}
    />
  );
};

export { AuroraRoot };
export type { AuroraRootProps };
