// Ported from HeroUI v3.2.6 packages/react/src/components/select/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { SelectClearButton, SelectIndicator, SelectTrigger, SelectValue } from "./trigger.tsx";
import { SelectItem, SelectPopover } from "./popover.tsx";
import { SelectRoot } from "./root.tsx";
import type {
  SelectClearButtonSpanProps,
  SelectIndicatorSpanProps,
  SelectTriggerProps,
  SelectValueProps,
} from "./trigger.tsx";
import type { SelectItemProps, SelectPopoverProps } from "./popover.tsx";
import type { SelectRootProps } from "./root.tsx";
import { SelectTags } from "./tags.tsx";
import type { SelectTagsProps } from "./tags.tsx";
import { SelectedTag, SelectedTagText, SelectedTagsCount } from "../../utils/selected-tags/index.ts";

/** A field that opens a list and shows what was chosen from it, one option or several. */
export const Select = Object.assign(SelectRoot, {
  Root: SelectRoot,
  Trigger: SelectTrigger,
  Value: SelectValue,
  Tags: SelectTags,
  Tag: SelectedTag,
  TagText: SelectedTagText,
  TagsCount: SelectedTagsCount,
  Indicator: SelectIndicator,
  ClearButton: SelectClearButton,
  Popover: SelectPopover,
  Item: SelectItem,
});

/** The props of all parts by name, such as `Select["TriggerProps"]`. */
export type Select<M extends "single" | "multiple" = "single"> = {
  Props: SelectRootProps<M>;
  RootProps: SelectRootProps<M>;
  TriggerProps: SelectTriggerProps;
  ValueProps: SelectValueProps;
  TagsProps: SelectTagsProps;
  IndicatorProps: SelectIndicatorSpanProps;
  ClearButtonProps: SelectClearButtonSpanProps;
  PopoverProps: SelectPopoverProps;
  ItemProps: SelectItemProps;
};

export {
  SelectClearButton,
  SelectIndicator,
  SelectItem,
  SelectPopover,
  SelectRoot,
  SelectTrigger,
  SelectTags,
  SelectValue,
};

export type { SelectRootProps, SelectRootProps as SelectProps } from "./root.tsx";
export type {
  SelectTriggerProps,
  SelectValueProps,
  SelectIndicatorProps,
  SelectIndicatorSpanProps,
  SelectClearButtonProps,
  SelectClearButtonSpanProps,
} from "./trigger.tsx";
export type { SelectPopoverProps, SelectItemProps } from "./popover.tsx";

export type { SelectTagsProps } from "./tags.tsx";
export { useSelectedTag, useSelectedTagsCount } from "../../utils/selected-tags/index.ts";
export type {
  SelectedTagsCountState,
  SelectedTagsLabels,
  SelectedTagState,
} from "../../utils/selected-tags/index.ts";

export { selectVariants } from "../../../styles/src/components/select/index.ts";

export type { SelectVariants } from "../../../styles/src/components/select/index.ts";
