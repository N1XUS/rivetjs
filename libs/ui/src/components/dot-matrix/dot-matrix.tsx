// DotMatrix: a mound of small dots at the bottom of a box that rises with a voice. Spec:
// docs/design/specs/2026-12-23-voice-components-design.md.
// - A layer for any box, like `BorderBeam`: it fills its parent behind the content (`:has(> .effect)`, effect.css). The server
//   renders the empty layer; `@rivetjs/cdk/effects` draws in it once it scrolls into view.
import { drawEffect, dotsField, stopEffect } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { dotMatrixVariants } from "../../../styles/src/components/dot-matrix/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { EFFECT_KEYS, effectOptions, type EffectProps } from "../../utils/effect-props.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = dotMatrixVariants();

interface DotMatrixRootProps extends EffectProps {
  /**
   * `"voice"`: the mound rises and widens with `voice` (without it, it breathes quietly). `"pulse"`: it swells and falls.
   * `"rotate"`: it wanders from side to side. `"none"`: it stays at one height.
   *
   * @default "voice"
   */
  motion?: EffectProps["motion"];
  /** Height of the mound, as a factor. @default 1 */
  size?: number;
}

const DotMatrixRoot = (props: DotMatrixRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", ...EFFECT_KEYS]);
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
      ref={layer}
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
