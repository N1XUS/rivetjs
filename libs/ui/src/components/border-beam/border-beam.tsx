import { beamField, drawEffect, stopEffect, type EffectMotion } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { borderBeamVariants } from "../../../styles/src/components/border-beam/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { EFFECT_KEYS, effectOptions, type EffectProps } from "../../utils/effect-props.ts";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = borderBeamVariants();

/** Props of the light. What is not here is the same for every effect. */
interface BorderBeamRootProps extends Omit<EffectProps, "look"> {
  /**
   * `"line"`: one crisp ring in the colours of the palette, without a glow; it turns with `motion="rotate"`.
   * The others as for every effect.
   *
   * @default "dither"
   */
  look?: EffectProps["look"] | "line";
  /**
   * `"rotate"`: two heads chase each other around the edge. `"pulse"`: the whole edge breathes. `"voice"`: the
   * edge follows `voice`. `"none"`: an even, still rim.
   *
   * @default "rotate"
   */
  motion?: EffectMotion;
}

/** Whether the canvas draws this combination. Styles alone make everything else. */
const isDrawn = (props: Pick<BorderBeamRootProps, "look" | "motion">): boolean =>
  props.look !== "line" && (props.look !== "glow" || props.motion === "voice");

/** Colours of the app for the ring that styles draw: two arcs with gaps, and the full circle for a still rim. */
const ringColors = (palette: EffectProps["palette"]): Record<string, string> | undefined => {
  if (palette === undefined || typeof palette === "string") return undefined;
  /** One color at its place on an arc, in percent of the circle. */
  const at = (color: string, i: number, from: number, to: number) =>
    `${color} ${Math.round(from + ((i + 0.5) / palette.length) * (to - from))}%`;
  /** All colors in order, on the arc between two places. */
  const arc = (from: number, to: number) =>
    palette.map((color, i) => at(color, i, from + 6, to - 6)).join(", ");
  return {
    "--border-beam-colors": `transparent 0 6%, ${arc(4, 48)}, transparent 48% 56%, ${arc(54, 96)}, transparent 94%`,
    "--border-beam-rim": [...palette, palette[0]].join(", "),
  };
};

/** What the drawing on the canvas needs to know. */
type CanvasProps = Pick<EffectProps, (typeof EFFECT_KEYS)[number]>;

/** The drawing on the canvas. A component of its own, so that a beam of styles alone ships no script. */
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

/** Light that travels along the edge of the box it stands in. It takes the round corners of that box. */
const BorderBeamRoot = (props: BorderBeamRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style", ...EFFECT_KEYS]);
  // Each kind of light appears when it is first needed and then stays, so that one look fades into the other.
  const seen = { glow: false, canvas: false, line: false };
  /** Whether the light is the crisp ring now. */
  const isLine = () => local.look === "line";
  /** Whether the ring of glow is, or was, needed. */
  const hasGlow = () => (seen.glow ||= !isLine() && !isDrawn(local));
  /** Whether the crisp ring is, or was, needed. */
  const hasLine = () => (seen.line ||= isLine());
  /** Whether the canvas is, or was, needed. */
  const hasCanvas = () => (seen.canvas ||= isDrawn(local));
  /** Size, speed and colours as variables, with the style of the app on top. */
  const style = () => ({
    ...(local.look === "glow" || local.look === "line" ? ringColors(local.palette) : undefined),
    ...(local.size === undefined ? {} : { "--border-beam-size": String(local.size) }),
    ...(local.speed === undefined ? {} : { "--border-beam-duration": `${6 / Math.max(0.05, local.speed)}s` }),
    ...styleOf(local.style),
  });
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
      style={style()}
    >
      {hasGlow() ? (
        <div
          class={SLOTS.glow()}
          data-hidden={isDrawn(local) || isLine() ? "true" : undefined}
          data-slot="border-beam-glow"
        >
          <div class={SLOTS.ring()} />
          <div class={SLOTS.ring()} />
          <div class={SLOTS.ring()} />
        </div>
      ) : null}
      {hasLine() ? (
        <div class={SLOTS.line()} data-hidden={isLine() ? undefined : "true"} data-slot="border-beam-line">
          <div class={SLOTS.lineLight()} />
        </div>
      ) : null}
      {hasCanvas() ? (
        <BorderBeamCanvas
          look={local.look as EffectProps["look"]}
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
