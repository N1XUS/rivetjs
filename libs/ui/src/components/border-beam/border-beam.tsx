// BorderBeam: light that travels the edge of a box. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - A layer for any box: `<Card><BorderBeam /></Card>`. It fills its parent behind the content and takes its radius; the
//   parent's positioning comes from `:has(> .effect)` (effect.css), so the server markup is final.
// - `look="glow"` with every motion but `"voice"` is CSS alone (three copies of one conic ring): no client effect is
//   registered, so the component ships no script. Everything else draws on canvases with `@rivetjs/cdk/effects`, started when
//   the layer scrolls into view.
// - `look` / `motion` may be live: the CSS rings leave as the canvas takes over, and the other way round.
import { beamField, drawEffect, stopEffect } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { borderBeamVariants } from "../../../styles/src/components/border-beam/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { EFFECT_KEYS, effectOptions, type EffectProps } from "../../utils/effect-props.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = borderBeamVariants();

interface BorderBeamRootProps extends EffectProps {
  /**
   * `"rotate"`: two heads chase each other around the edge. `"pulse"`: the whole edge breathes. `"voice"`: the edge follows
   * `voice`. `"none"`: an even, still rim.
   *
   * @default "rotate"
   */
  motion?: EffectProps["motion"];
}

/** The canvas draws this combination; everything else is CSS. */
const isDrawn = (props: { look?: EffectProps["look"]; motion?: EffectProps["motion"] }): boolean => props.look !== "glow" || props.motion === "voice";

/** Own colours for the CSS ring: two arcs with gaps (rotate), or the full circle (pulse, none). */
const ringColors = (palette: EffectProps["palette"]): Record<string, string> | undefined => {
  if (palette === undefined || typeof palette === "string") return undefined;
  const at = (color: string, i: number, from: number, to: number) => `${color} ${Math.round(from + ((i + 0.5) / palette.length) * (to - from))}%`;
  const arc = (from: number, to: number) => palette.map((color, i) => at(color, i, from + 6, to - 6)).join(", ");
  return {
    "--border-beam-colors": `transparent 0 6%, ${arc(4, 48)}, transparent 48% 56%, ${arc(54, 96)}, transparent 94%`,
    "--border-beam-rim": [...palette, palette[0]].join(", "),
  };
};

type CanvasProps = Pick<BorderBeamRootProps, (typeof EFFECT_KEYS)[number]>;

/** The canvas half. A component of its own: a beam that is CSS alone never registers a client effect, so it ships no script. */
const BorderBeamCanvas = (props: CanvasProps): JSX.Element => {
  const layer = createRef<HTMLDivElement>();
  clientEffect(
    () => {
      const element = layer();
      if (!element) return;
      const options = effectOptions(props, "rotate");
      if (!isDrawn(props)) options.isActive = false;
      drawEffect(element, beamField, options);
    },
    { when: "visible" },
  );
  onCleanup(() => {
    const element = layer();
    if (element) stopEffect(element);
  });
  return <div ref={layer} class={SLOTS.canvas()} data-slot="border-beam-canvas" />;
};

const BorderBeamRoot = (props: BorderBeamRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style", ...EFFECT_KEYS]);
  // Each half appears when first needed and then stays, so a change of look crosses over. The first render follows the
  // values alone: the server does not know whether a prop will change, and its markup must match the browser's.
  const seen = { glow: false, canvas: false };
  const hasGlow = () => (seen.glow ||= !isDrawn(local));
  const hasCanvas = () => (seen.canvas ||= isDrawn(local));
  return (
    <div
      {...rest}
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-active={local.isActive === false ? "false" : undefined}
      data-motion={local.motion ?? "rotate"}
      data-palette={typeof local.palette === "string" ? local.palette : undefined}
      data-paused={local.isPaused ? "true" : undefined}
      data-slot="border-beam"
      data-status={local.status}
      style={{
        ...(local.look === "glow" ? ringColors(local.palette) : undefined),
        ...(local.size === undefined ? {} : { "--border-beam-size": String(local.size) }),
        ...(local.speed === undefined ? {} : { "--border-beam-duration": `${6 / Math.max(0.05, local.speed)}s` }),
        ...((local.style as object | undefined) ?? {}),
      }}
    >
      {hasGlow() ? (
        <div class={SLOTS.glow()} data-hidden={isDrawn(local) ? "true" : undefined} data-slot="border-beam-glow">
          <div class={SLOTS.ring()} />
          <div class={SLOTS.ring()} />
          <div class={SLOTS.ring()} />
        </div>
      ) : null}
      {hasCanvas() ? (
        <BorderBeamCanvas
          look={local.look}
          palette={local.palette}
          motion={local.motion}
          status={local.status}
          size={local.size}
          speed={local.speed}
          dotSize={local.dotSize}
          isActive={local.isActive}
          isPaused={local.isPaused}
          voice={local.voice}
        />
      ) : null}
    </div>
  );
};

export { BorderBeamRoot };
export type { BorderBeamRootProps };
