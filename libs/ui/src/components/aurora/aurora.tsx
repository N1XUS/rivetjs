// Aurora: light that rises from the bottom edge of a box. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - A layer for any box, like `BorderBeam`: it fills its parent behind the content (`:has(> .effect)`, effect.css). The server
//   renders the empty layer; `@rivetjs/cdk/effects` draws in it once it scrolls into view.
import { drawEffect, auroraField, stopEffect } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { auroraVariants } from "../../../styles/src/components/aurora/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { EFFECT_KEYS, effectOptions, type EffectProps } from "../../utils/effect-props.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = auroraVariants();

interface AuroraRootProps extends EffectProps {
  /**
   * `"voice"`: five bands rise with `voice` (without it they breathe quietly). `"pulse"`: the light swells and falls.
   * `"rotate"`: soft waves whose colours drift along the edge. `"none"`: soft waves with fixed colours.
   *
   * @default "voice"
   */
  motion?: EffectProps["motion"];
  /** Height of the light, as a factor. @default 1 */
  size?: number;
}

const AuroraRoot = (props: AuroraRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", ...EFFECT_KEYS]);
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
      ref={layer}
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
