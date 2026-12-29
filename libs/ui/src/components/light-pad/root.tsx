import { tick } from "@rivetjs/cdk/gestures";
import { useLocale } from "@rivetjs/cdk/i18n";
import { hexOf, KELVIN_RANGE, LIGHT_PRESETS, toneAs, toneRgb } from "@rivetjs/cdk/light-tone";
import type { KelvinRange, LightKind, LightPreset, LightTone, LightValue } from "@rivetjs/cdk/light-tone";
import { computed, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { lightPadVariants } from "../../../styles/src/components/light-pad/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, StyleProp } from "../../utils/part-props.ts";
import { LightPadBrightness } from "./brightness.tsx";
import { LightPadContext } from "./context.ts";
import type { LightPadContextValue, LightPadState } from "./context.ts";
import { LightPadField } from "./field.tsx";
import { LightPadHeader } from "./header.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import type { LightPadLabels } from "./labels.ts";
import { lightName } from "./light-name.ts";
import { createLightState } from "./light-state.ts";
import type { LightProps } from "./light-state.ts";
import { KINDS, LightPadModes } from "./modes.tsx";
import { LightPadPresets } from "./presets.tsx";
import { LightPadLive } from "./status.tsx";

const SLOTS = lightPadVariants();

/** What an app passes to `LightPad`: the light, what the lamp can do, and the words. */
export interface LightPadRootProps extends Omit<ElementProps<"div">, "onChange" | "style">, LightProps {
  /** Styles and CSS variables for the root element. */
  style?: StyleProp;
  /** Name of the lamp, such as "Floor lamp". */
  label?: string;
  /** Called when the finger is up, or after a key, a kind or a ready light was pressed. */
  onChangeEnd?: (light: LightValue) => void;
  /** Called by "Try again", which is only there with this handler. */
  onRetry?: () => void;
  /** What the lamp can do. The rest is switched off. @default all three */
  modes?: readonly LightKind[];
  /** The warmest and the coolest white of the lamp. @default [2200, 6500] */
  kelvinRange?: KelvinRange;
  /** Ready lights of every kind, in place of ours. @default LIGHT_PRESETS */
  presets?: readonly LightPreset[];
  /** Replaces our English words, all of them or some. */
  labels?: Partial<LightPadLabels>;
  /** Keeps people from changing the light in any part. */
  isDisabled?: boolean;
  /** The parts, in your order, with anything of yours between them. @default Header, Modes, Field, Presets and Brightness */
  children?: PartChildren<LightPadState>;
}

/** Holds the light of one lamp and shares it with the parts inside. */
export const LightPadRoot = (props: LightPadRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "aria-label",
    "asked",
    "children",
    "class",
    "defaultValue",
    "isDisabled",
    "isUnanswered",
    "kelvinRange",
    "label",
    "labels",
    "modes",
    "onChange",
    "onChangeEnd",
    "onRetry",
    "presets",
    "ref",
    "style",
    "value",
  ]);
  const { locale } = useLocale();
  const { light, face, isKindChanged, put } = createLightState(local);
  const isHeld = signal(false);

  // Computed, so that a finger on the field does not draw the parts of this kind again.
  const kind = computed((): LightKind => light().tone.kind);
  /** All words, those of the app in place of ours. */
  const labels = (): LightPadLabels => ({ ...DEFAULT_LABELS, ...local.labels });
  /** Ready lights of every kind, those of the app or ours. */
  const allPresets = (): readonly LightPreset[] => local.presets ?? LIGHT_PRESETS;
  /** The whites this lamp can show. */
  const range = (): KelvinRange => local.kelvinRange ?? KELVIN_RANGE;

  const state: LightPadState = {
    label: () => local.label,
    light,
    kind,
    name: () => lightName(light().tone, { presets: allPresets(), labels: labels(), locale }),
    modes: () => local.modes ?? KINDS,
    presets: () => allPresets().filter((preset) => canShow(preset, kind(), range())),
    isHeld,
    isUnanswered: () => face() === "unanswered",
    isDisabled: () => !!local.isDisabled,
    put,
    end: () => local.onChangeEnd?.(untrack(light)),
    retry: () => local.onRetry?.(),
  };
  const context: LightPadContextValue = {
    state,
    labels,
    range,
    allPresets,
    hold: (next) => isHeld.set(next),
    hasRetry: () => local.onRetry !== undefined,
    chooseKind(next) {
      const now = untrack(light);
      if (next === now.tone.kind) return;
      tick(6);
      put({ ...now, tone: toneAs(next, now.tone, untrack(range)) });
      state.end();
    },
    choosePreset(preset) {
      tick(8);
      put({ ...untrack(light), tone: preset.tone });
      state.end();
    },
    isOwnLayout: untrack(() => local.children !== undefined),
  };
  return (
    <div
      role="group"
      aria-label={local["aria-label"] ?? local.label}
      data-slot="light-pad"
      {...rest}
      ref={(element) => bindRef(element, local.ref as never)}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-changed={isKindChanged() ? "true" : undefined}
      data-face={face()}
      data-kind={kind()}
      style={{ ...local.style, ...toneColors(light().tone) }}
    >
      <Provider token={LightPadContext} value={context}>
        {context.isOwnLayout ? (
          <>
            {renderChildren(local.children, state)}
            <LightPadLive />
          </>
        ) : (
          <>
            <LightPadHeader />
            <LightPadModes />
            <LightPadField />
            <LightPadPresets />
            <LightPadBrightness />
          </>
        )}
      </Provider>
    </div>
  );
};

/** Tells whether a ready light is of this kind and a white the lamp can reach. */
const canShow = ({ tone }: LightPreset, kind: LightKind, [warmest, coolest]: KelvinRange): boolean =>
  tone.kind === kind && (tone.kind !== "white" || (tone.kelvin >= warmest && tone.kelvin <= coolest));

/** The light as three CSS colors, equal ones for a light with one color: so every kind fades into every other. */
const toneColors = (tone: LightTone): StyleProp => {
  const colors = toneRgb(tone).map(hexOf);
  /** The color at a place, or the last one there is. */
  const at = (index: number): string => colors[Math.min(index, colors.length - 1)] ?? "#ffffff";
  return { "--light-pad-tone-1": at(0), "--light-pad-tone-2": at(1), "--light-pad-tone-3": at(2) };
};
