// Ported from HeroUI v3.2.6 packages/react/src/components/combo-box/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  ComboBoxInputGroup,
  ComboBoxItem,
  ComboBoxPopover,
  ComboBoxRoot,
  ComboBoxTrigger,
  ComboBoxValue,
} from "./combo-box.tsx";
import type {
  ComboBoxInputGroupProps,
  ComboBoxItemProps,
  ComboBoxPopoverProps,
  ComboBoxRootProps,
  ComboBoxTriggerProps,
  ComboBoxValueProps,
} from "./combo-box.tsx";
import { ComboBoxTags } from "./tags.tsx";
import type { ComboBoxTagsProps } from "./tags.tsx";
import {
  SelectedTag,
  SelectedTagRemove,
  SelectedTagsCount,
  SelectedTagText,
} from "../../utils/selected-tags/index.ts";

/** A field to type into that narrows down a list, from which one option or several are chosen. */
export const ComboBox = Object.assign(ComboBoxRoot, {
  Root: ComboBoxRoot,
  InputGroup: ComboBoxInputGroup,
  Value: ComboBoxValue,
  Tags: ComboBoxTags,
  Tag: SelectedTag,
  TagText: SelectedTagText,
  TagRemove: SelectedTagRemove,
  TagsCount: SelectedTagsCount,
  Trigger: ComboBoxTrigger,
  Popover: ComboBoxPopover,
  Item: ComboBoxItem,
});

/** The props of all parts by name, such as `ComboBox["TriggerProps"]`. */
export type ComboBox<T extends object = object, M extends "single" | "multiple" = "single"> = {
  Props: ComboBoxRootProps<T, M>;
  RootProps: ComboBoxRootProps<T, M>;
  InputGroupProps: ComboBoxInputGroupProps;
  ValueProps: ComboBoxValueProps<T>;
  TagsProps: ComboBoxTagsProps<T>;
  TriggerProps: ComboBoxTriggerProps;
  PopoverProps: ComboBoxPopoverProps;
  ItemProps: ComboBoxItemProps<T>;
};

export {
  ComboBoxRoot,
  ComboBoxInputGroup,
  ComboBoxTags,
  ComboBoxValue,
  ComboBoxTrigger,
  ComboBoxPopover,
  ComboBoxItem,
};

export type {
  ComboBoxRootProps,
  ComboBoxRootProps as ComboBoxProps,
  ComboBoxInputGroupProps,
  ComboBoxValueProps,
  ComboBoxValueRenderProps,
  ComboBoxTriggerProps,
  ComboBoxPopoverProps,
  ComboBoxItemProps,
} from "./combo-box.tsx";

export type { ComboBoxTagsProps } from "./tags.tsx";
export { useSelectedTag, useSelectedTagsCount } from "../../utils/selected-tags/index.ts";
export type {
  SelectedTagsCountState,
  SelectedTagsLabels,
  SelectedTagState,
} from "../../utils/selected-tags/index.ts";

export { ComboBoxContext } from "./combo-box.tsx";

export { comboBoxVariants } from "../../../styles/src/components/combo-box/index.ts";

export type { ComboBoxVariants } from "../../../styles/src/components/combo-box/index.ts";
