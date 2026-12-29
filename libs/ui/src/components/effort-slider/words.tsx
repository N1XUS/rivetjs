import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { TriangleAlert } from "lucide";

import { effortSliderVariants } from "../../../styles/src/components/effort-slider/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { LabelRoot } from "../label/label.tsx";
import type { LabelRootProps } from "../label/label.tsx";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";
import type { TextSwapRootProps } from "../text-swap/text-swap.tsx";
import { useEffort } from "./context.ts";
import { toneOf } from "./levels.ts";
import type { EffortLevel } from "./levels.ts";

const SLOTS = effortSliderVariants();

/** Props of the line above the slider. */
export interface EffortSliderHeaderProps extends PartProps<"div"> {}

/** Holds the words above the slider. */
export const EffortSliderHeader = (props: EffortSliderHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div data-slot="effort-slider-header" {...rest} class={composeSlotClassName(SLOTS.header, local.class)}>
      {local.children}
    </div>
  );
};

/** Names the slider, also for screen readers. */
export const EffortSliderLabel = (props: LabelRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <LabelRoot {...rest} class={composeSlotClassName(SLOTS.label, local.class as string)} />;
};

/** Props of the words that follow the level. */
export interface EffortSliderTextProps extends Omit<TextSwapRootProps, "children"> {
  /** What to write for a level instead. Text only: its letters change into the next ones. */
  children?: string | number | ((level: EffortLevel) => string | number);
}

/** Picks the words for a level: ours, those of the app, or what its function gives. */
const textFor = (
  children: EffortSliderTextProps["children"],
  level: EffortLevel,
  usual: string,
): string | number => {
  if (children === undefined) return usual;
  const isFunction = typeof children === "function" && !isSlot(children);
  return isFunction ? children(level) : (children as string | number);
};

/** Name of the level. Words change into each other; the last one is written in its light. */
export const EffortSliderValue = (props: EffortSliderTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { level } = useEffort("EffortSlider.Value");
  return (
    <TextSwapRoot
      aria-hidden="true"
      data-slot="effort-slider-value"
      {...rest}
      class={composeSlotClassName(SLOTS.value, local.class)}
      data-tone={toneOf(level())}
    >
      {textFor(local.children, level(), level().label)}
    </TextSwapRoot>
  );
};

/** One line about the level, below the slider. */
export const EffortSliderHint = (props: EffortSliderTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { level } = useEffort("EffortSlider.Hint");
  return (
    <TextSwapRoot
      data-slot="effort-slider-hint"
      {...rest}
      class={composeSlotClassName(SLOTS.hint, local.class)}
    >
      {textFor(local.children, level(), level().hint ?? "")}
    </TextSwapRoot>
  );
};

/** Props of the short remark beside the name. */
export interface EffortSliderBadgeProps extends ElementProps<"span"> {
  /** What stands in the badge of a level instead. @default its text, with a triangle before a warning */
  children?: (level: EffortLevel) => Content;
}

/** The remarks of all levels lie in one place; the one of the level is seen. */
export const EffortSliderBadge = (props: EffortSliderBadgeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { level, levels } = useEffort("EffortSlider.Badge");
  const draw = local.children;
  return (
    <span
      aria-hidden="true"
      data-slot="effort-slider-badge"
      {...rest}
      class={composeSlotClassName(SLOTS.badgeSlot, local.class)}
    >
      {untrack(levels)
        .filter(({ badge }) => badge)
        .map((item) => (
          <span
            class={SLOTS.badge()}
            data-current={level().id === item.id ? "true" : undefined}
            data-tone={toneOf(item)}
          >
            {draw ? (
              draw(item)
            ) : (
              <>
                {item.tone === "warning" ? <Icon icon={TriangleAlert} size={14} /> : null}
                {item.badge}
              </>
            )}
          </span>
        ))}
    </span>
  );
};
