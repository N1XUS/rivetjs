// Ported from HeroUI v3.2.6 packages/react/src/components/autocomplete/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { AutocompleteRoot } from "./autocomplete.tsx";
import type { AutocompleteRootProps } from "./autocomplete.tsx";
import {
  AutocompleteClearButton,
  AutocompleteIndicator,
  AutocompleteTrigger,
  AutocompleteValue,
} from "./field.tsx";
import type {
  AutocompleteClearButtonButtonProps,
  AutocompleteIndicatorSpanProps,
  AutocompleteTriggerProps,
  AutocompleteValueProps,
} from "./field.tsx";
import { AutocompleteFilter, AutocompleteItem, AutocompletePopover } from "./panel.tsx";
import type { AutocompleteFilterProps, AutocompleteItemProps, AutocompletePopoverProps } from "./panel.tsx";
import { AutocompleteTags } from "./tags.tsx";
import type { AutocompleteTagsProps } from "./tags.tsx";
import {
  SelectedTag,
  SelectedTagRemove,
  SelectedTagText,
  SelectedTagsCount,
} from "../../utils/selected-tags/index.ts";

/** A field that opens a panel with a search field and a list, for a choice out of many. */
export const Autocomplete = Object.assign(AutocompleteRoot, {
  Root: AutocompleteRoot,
  Trigger: AutocompleteTrigger,
  Value: AutocompleteValue,
  Tags: AutocompleteTags,
  Tag: SelectedTag,
  TagText: SelectedTagText,
  TagRemove: SelectedTagRemove,
  TagsCount: SelectedTagsCount,
  Indicator: AutocompleteIndicator,
  Popover: AutocompletePopover,
  Filter: AutocompleteFilter,
  ClearButton: AutocompleteClearButton,
  Item: AutocompleteItem,
});

/** The props of all parts by name, such as `Autocomplete["TriggerProps"]`. */
export type Autocomplete<M extends "single" | "multiple" = "single", T extends object = object> = {
  Props: AutocompleteRootProps<M, T>;
  RootProps: AutocompleteRootProps<M, T>;
  TriggerProps: AutocompleteTriggerProps;
  ValueProps: AutocompleteValueProps;
  TagsProps: AutocompleteTagsProps;
  IndicatorProps: AutocompleteIndicatorSpanProps;
  PopoverProps: AutocompletePopoverProps;
  FilterProps: AutocompleteFilterProps;
  ClearButtonProps: AutocompleteClearButtonButtonProps;
  ItemProps: AutocompleteItemProps<T>;
};

export {
  AutocompleteClearButton,
  AutocompleteFilter,
  AutocompleteTrigger,
  AutocompleteIndicator,
  AutocompleteItem,
  AutocompletePopover,
  AutocompleteRoot,
  AutocompleteTags,
  AutocompleteValue,
};

export type { AutocompleteRootProps, AutocompleteRootProps as AutocompleteProps } from "./autocomplete.tsx";
export type {
  AutocompleteTriggerProps,
  AutocompleteValueProps,
  AutocompleteIndicatorProps,
  AutocompleteIndicatorSpanProps,
  AutocompleteClearButtonProps,
  AutocompleteClearButtonButtonProps,
} from "./field.tsx";
export type { AutocompletePopoverProps, AutocompleteFilterProps, AutocompleteItemProps } from "./panel.tsx";

export type { AutocompleteTagsProps } from "./tags.tsx";
export { useSelectedTag, useSelectedTagsCount } from "../../utils/selected-tags/index.ts";
export type {
  SelectedTagsCountState,
  SelectedTagsLabels,
  SelectedTagState,
} from "../../utils/selected-tags/index.ts";

export { autocompleteVariants } from "../../../styles/src/components/autocomplete/index.ts";

export type { AutocompleteVariants } from "../../../styles/src/components/autocomplete/index.ts";
