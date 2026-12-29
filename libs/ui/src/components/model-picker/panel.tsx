import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { modelPickerVariants } from "../../../styles/src/components/model-picker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { EffortSliderRoot } from "../effort-slider/root.tsx";
import type { EffortSliderRootProps } from "../effort-slider/root.tsx";
import { LabelRoot } from "../label/label.tsx";
import { ListBoxItemIndicator, ListBoxItemRoot } from "../list-box-item/list-box-item.tsx";
import type { ListBoxItemRootProps } from "../list-box-item/list-box-item.tsx";
import { ListBoxRoot } from "../list-box/list-box.tsx";
import type { ListBoxRootProps } from "../list-box/list-box.tsx";
import { PopoverContent } from "../popover/popover.tsx";
import type { PopoverContentProps } from "../popover/popover.tsx";
import { SwitchRoot } from "../switch/switch.tsx";
import type { SwitchRootProps } from "../switch/switch.tsx";
import { usePicker } from "./context.ts";
import type { PickerModel } from "./context.ts";
import { createRowMark } from "./row-mark.ts";

const SLOTS = modelPickerVariants();

/** Props of the panel, which takes the props of a popover. */
export interface ModelPickerPopoverProps extends Omit<
  PopoverContentProps,
  "children" | "class" | "dialog" | "title"
> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in the panel. @default the models, and the effort when there are levels */
  children?: Content;
}

/** The panel with the models and the effort. */
export const ModelPickerPopover = (props: ModelPickerPopoverProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { picker, words } = usePicker("ModelPicker.Popover");
  return (
    <PopoverContent
      placement="bottom start"
      data-slot="model-picker-popover"
      aria-label={words("model")}
      {...rest}
      class={composeSlotClassName(SLOTS.popover, local.class)}
    >
      <div class={SLOTS.panel()} data-effort-ground="">
        {local.children ?? (
          <>
            <ModelPickerList />
            {picker.levels().length ? <ModelPickerEffort /> : null}
          </>
        )}
      </div>
    </PopoverContent>
  );
};

/** Props of our ListBox that follow from the choice, so an app cannot set them. */
type OwnedByPicker =
  | "items"
  | "children"
  | "class"
  | "selectionMode"
  | "selectedKeys"
  | "defaultSelectedKeys"
  | "onSelectionChange"
  | "disallowEmptySelection";

/** Props of the list of models. */
export interface ModelPickerListProps extends Omit<ListBoxRootProps<PickerModel>, OwnedByPicker> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Renders one row; without it every row is a `ModelPicker.Item`. */
  children?: (model: PickerModel) => JSX.Element;
}

/** The models, one of which is always chosen. */
export const ModelPickerList = (props: ModelPickerListProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { picker, words } = usePicker("ModelPicker.List");
  const draw = local.children;
  const list = createRef<HTMLElement>();
  const mark = createRowMark(list);
  clientEffect(() => mark.attach());
  return (
    <ListBoxRoot<PickerModel>
      ref={list as never}
      aria-label={words("model")}
      autoFocus
      data-slot="model-picker-list"
      {...rest}
      class={composeSlotClassName(SLOTS.list, local.class)}
      items={() => picker.models()}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[picker.model().id]}
      onSelectionChange={(keys) => {
        const id = keys === "all" ? undefined : [...keys][0];
        if (id !== undefined) mark.follow(() => picker.selectModel(String(id)));
      }}
    >
      {(model: PickerModel) => (draw ? draw(model) : <ModelPickerItem model={model} />)}
    </ListBoxRoot>
  );
};

/** Props of one row of the list. */
export interface ModelPickerItemProps extends Omit<
  ListBoxItemRootProps,
  "id" | "textValue" | "children" | "class"
> {
  /** The model that this row stands for. */
  model: PickerModel;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Replaces the name and the line under it. The check mark stays. */
  children?: Content;
}

/** One model with its name, a line about it and a check mark. */
export const ModelPickerItem = (props: ModelPickerItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["model", "class", "children"]);
  const { id, name, description, isDisabled } = local.model;
  return (
    <ListBoxItemRoot
      isDisabled={isDisabled}
      {...rest}
      id={id}
      textValue={description ? `${name}, ${description}` : name}
      class={composeSlotClassName(SLOTS.item, local.class)}
    >
      <span aria-hidden="true" class={SLOTS.mark()} data-slot="model-picker-mark" />
      {local.children ?? (
        <span class={SLOTS.itemText()}>
          <LabelRoot>{name}</LabelRoot>
          {description ? <DescriptionRoot>{description}</DescriptionRoot> : null}
        </span>
      )}
      <ListBoxItemIndicator />
    </ListBoxItemRoot>
  );
};

/** Props of the slider in the panel. Levels and value come from the picker. */
export interface ModelPickerEffortProps extends Omit<
  EffortSliderRootProps,
  "levels" | "value" | "defaultValue" | "onChange"
> {}

/** The `EffortSlider` of the picker, with its levels and its level. */
export const ModelPickerEffort = (props: ModelPickerEffortProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "label"]);
  const { picker, words } = usePicker("ModelPicker.Effort");
  return (
    <div class={composeSlotClassName(SLOTS.effort, local.class)} data-slot="model-picker-effort">
      <EffortSliderRoot
        {...rest}
        label={local.label ?? words("effort")}
        levels={picker.levels()}
        value={() => picker.level()?.id ?? ""}
        onChange={picker.selectLevel}
      />
    </div>
  );
};

/** Props of a switch in the panel, which takes all props of our Switch. */
export interface ModelPickerOptionProps extends Omit<SwitchRootProps, "class" | "children"> {
  /** Added to the classes of the row, and wins over them. */
  class?: string;
}

/** Something else that is on or off: a `Switch` in a row of the panel. */
export const ModelPickerOption = (props: ModelPickerOptionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div class={composeSlotClassName(SLOTS.option, local.class)} data-slot="model-picker-option">
      <SwitchRoot {...rest} />
    </div>
  );
};
