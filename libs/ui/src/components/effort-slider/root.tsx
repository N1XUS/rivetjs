import { attachEffortLight } from "@rivetjs/cdk/effort-slider";
import type { EffortLightController } from "@rivetjs/cdk/effort-slider";
import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { effortSliderVariants } from "../../../styles/src/components/effort-slider/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { SliderRoot } from "../slider/slider.tsx";
import type { SliderRootProps } from "../slider/slider.tsx";
import { EffortSliderContext } from "./context.ts";
import type { EffortSliderState } from "./context.ts";
import { EFFORT_LEVELS, toneOf } from "./levels.ts";
import type { EffortLevel } from "./levels.ts";
import { EffortSliderTrack } from "./track.tsx";
import {
  EffortSliderBadge,
  EffortSliderHeader,
  EffortSliderHint,
  EffortSliderLabel,
  EffortSliderValue,
} from "./words.tsx";

const SLOTS = effortSliderVariants();

/** Light, not theme colours: the sparks from the first to the last. The line has the same ones as CSS variables. */
const LIGHT = ["#1f7bff", "#6a35ff", "#a92bff", "#ff3fb4"];

/** Props of our Slider that follow from the levels, so an app cannot set them. */
type OwnedByLevels =
  | "value"
  | "defaultValue"
  | "onChange"
  | "onChangeEnd"
  | "minValue"
  | "maxValue"
  | "step"
  | "formatOptions"
  | "valueLabel"
  | "children"
  | "label"
  | "class"
  | "orientation"
  | "showBubble";

/** What an app sets on a slider with named levels. */
export interface EffortSliderRootProps extends Omit<SliderRootProps<number>, OwnedByLevels> {
  /** From the least to the most. @default six, from "Low" to "Ultra" */
  levels?: readonly EffortLevel[];
  /** The id of a level; an accessor or a two-way Signal. */
  value?: string | Signal<string> | (() => string);
  /** The level to start with when the component holds it. @default the second level */
  defaultValue?: string;
  /** Called with every level the thumb passes. */
  onChange?: (id: string) => void;
  /** Stands before the name of the level. @default "Effort" */
  label?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Replaces `Header`, `Track` and `Hint`. */
  children?: Content;
}

/** How hard a model should think: a slider with named levels. */
export const EffortSliderRoot = (props: EffortSliderRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "levels",
    "value",
    "defaultValue",
    "onChange",
    "label",
    "class",
    "children",
    "ref",
  ]);
  /** The levels of the app, or our six. */
  const levels = (): readonly EffortLevel[] => local.levels ?? EFFORT_LEVELS;
  const chosen = controllable<string>(
    accessorIfLive(local, "value") as string | undefined,
    local.defaultValue ?? untrack(() => (levels()[1] ?? levels()[0])!.id),
    (id: string) => local.onChange?.(id),
  );
  /** Place of the chosen level. An id nobody knows counts as the first one. */
  const index = (): number => {
    const at = levels().findIndex(({ id }) => id === chosen.value());
    return Math.max(0, at);
  };
  /** The chosen level itself, for all parts. */
  const level = (): EffortLevel => levels()[index()]!;
  /** What a screen reader hears for a place on the line. */
  const nameAt = (at: number): string => {
    const { label, badge } = levels()[at] ?? level();
    return badge ? `${label}, ${badge}` : label;
  };
  const state: EffortSliderState = { level, levels, select: (id) => setControlledValue(chosen, id) };

  const root = createRef<HTMLDivElement>();
  let light: EffortLightController | undefined;
  clientEffect(
    () => {
      const isUltra = toneOf(level()) === "ultra";
      const element = root();
      if (!element) return;
      const isFirst = !light;
      light ??= attachEffortLight(element, { colors: LIGHT });
      light.set(isUltra, isFirst);
    },
    { when: "interaction" },
  );
  onCleanup(() => light?.destroy());

  /** The slider with its parts, made inside the provider. */
  const body = () => (
    <SliderRoot<number>
      data-slot="effort-slider"
      {...(rest as object)}
      ref={
        ((element: HTMLDivElement) => {
          bindRef(element, root as never);
          bindRef(element, local.ref as never);
        }) as never
      }
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-tone={toneOf(level())}
      showBubble={false}
      minValue={0}
      maxValue={levels().length - 1}
      step={1}
      value={index()}
      valueLabel={(at: number) => nameAt(at)}
      onChange={(at) => state.select(levels()[at]!.id)}
    >
      {local.children ?? (
        <>
          <EffortSliderHeader>
            <EffortSliderLabel>{local.label ?? "Effort"}</EffortSliderLabel>
            <EffortSliderValue />
            <EffortSliderBadge />
          </EffortSliderHeader>
          <EffortSliderTrack />
          <EffortSliderHint />
        </>
      )}
    </SliderRoot>
  );
  return (
    <Provider token={EffortSliderContext} value={state}>
      {body()}
    </Provider>
  );
};
