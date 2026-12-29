import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronDown } from "lucide";

import { modelPickerVariants } from "../../../styles/src/components/model-picker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";
import type { TextSwapRootProps } from "../text-swap/text-swap.tsx";
import { usePicker } from "./context.ts";
import type { ModelPickerState } from "./context.ts";

const SLOTS = modelPickerVariants();

/** Props of the button that says the choice and opens the panel. */
export interface ModelPickerTriggerProps extends Omit<ButtonRootProps, "children" | "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Replaces `Name`, `Level` and `Indicator`; a function gets the state. */
  children?: Content | ((state: ModelPickerState) => Content);
}

/** Says what is chosen and opens the panel. It is always as wide as its words. */
export const ModelPickerTrigger = (props: ModelPickerTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { picker, words } = usePicker("ModelPicker.Trigger");
  return (
    <ButtonRoot
      variant="tertiary"
      data-slot="model-picker-trigger"
      aria-label={words("trigger")(picker.model().name, picker.level()?.label)}
      {...rest}
      class={composeSlotClassName(SLOTS.trigger, local.class)}
    >
      {local.children === undefined ? (
        <>
          <ModelPickerName />
          <ModelPickerLevel />
          <ModelPickerIndicator />
        </>
      ) : (
        renderChildren(local.children, picker)
      )}
    </ButtonRoot>
  );
};

/** Props of the words on the button: those of our TextSwap. */
export type ModelPickerTextProps = Omit<TextSwapRootProps, "children">;

/** Name of the model, on the button. */
export const ModelPickerName = (props: ModelPickerTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { picker } = usePicker("ModelPicker.Name");
  return (
    <TextSwapRoot
      data-slot="model-picker-name"
      {...rest}
      class={composeSlotClassName(SLOTS.name, local.class)}
    >
      {picker.model().name}
    </TextSwapRoot>
  );
};

/** The level of effort in one word. */
export const ModelPickerLevel = (props: ModelPickerTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { picker } = usePicker("ModelPicker.Level");
  return (
    <TextSwapRoot
      data-slot="model-picker-level"
      {...rest}
      class={composeSlotClassName(SLOTS.level, local.class)}
      data-tone={picker.level()?.tone ?? "default"}
    >
      {picker.level()?.label ?? ""}
    </TextSwapRoot>
  );
};

/** Props of a small icon on the button. */
export interface ModelPickerFlagProps extends PartProps<"span"> {
  /** Whether it takes its place, or gives it back. */
  isShown: boolean;
}

/** An icon in the button for something that is on: the plans of big tasks, a search on the web. Say it in the name of the button too. */
export const ModelPickerFlag = (props: ModelPickerFlagProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "isShown"]);
  return (
    <span
      aria-hidden="true"
      data-slot="model-picker-flag"
      {...rest}
      class={composeSlotClassName(SLOTS.flag, local.class)}
      data-shown={local.isShown ? "true" : undefined}
    >
      <span class={SLOTS.flagIcon()}>{local.children}</span>
    </span>
  );
};

/** The arrow that turns while the panel is open. */
export const ModelPickerIndicator = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <span
      aria-hidden="true"
      data-slot="model-picker-indicator"
      {...rest}
      class={composeSlotClassName(SLOTS.indicator, local.class)}
    >
      {local.children ?? <Icon icon={ChevronDown} size={16} />}
    </span>
  );
};
