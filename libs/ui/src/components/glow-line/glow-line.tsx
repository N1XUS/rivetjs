// GlowLine: a bright line with a halo on the bottom edge of a box. Spec:
// docs/design/specs/2026-12-23-voice-components-design.md.
// - A layer for any box, like `BorderBeam`: it fills its parent behind the content (`:has(> .effect)`, effect.css). The server
//   renders the empty layer; `@rivetjs/cdk/effects` draws in it once it scrolls into view.
import { drawEffect, lineField, stopEffect } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { glowLineVariants } from "../../../styles/src/components/glow-line/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { EFFECT_KEYS, effectOptions, type EffectProps } from "../../utils/effect-props.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = glowLineVariants();

interface GlowLineRootProps extends EffectProps {
  /**
   * `"rotate"`: the light travels from side to side. `"pulse"`: it swells and falls in the middle. `"voice"`: it widens and
   * brightens with `voice`. `"none"`: it stays still in the middle.
   *
   * @default "rotate"
   */
  motion?: EffectProps["motion"];
  /** Height of the halo, as a factor. @default 1 */
  size?: number;
}

const GlowLineRoot = (props: GlowLineRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", ...EFFECT_KEYS]);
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
      ref={layer}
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
