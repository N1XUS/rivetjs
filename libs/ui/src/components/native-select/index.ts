import {
  NativeSelectIndicator,
  NativeSelectOptGroup,
  NativeSelectOption,
  NativeSelectRoot,
  NativeSelectTrigger,
} from "./native-select.tsx";
import type {
  NativeSelectIndicatorSpanProps,
  NativeSelectOptGroupProps,
  NativeSelectOptionProps,
  NativeSelectRootProps,
  NativeSelectTriggerProps,
} from "./native-select.tsx";

/** A field with the list of the browser itself, for short plain choices, and the picker of a phone. */
export const NativeSelect = Object.assign(NativeSelectRoot, {
  Root: NativeSelectRoot,
  Trigger: NativeSelectTrigger,
  Indicator: NativeSelectIndicator,
  Option: NativeSelectOption,
  OptGroup: NativeSelectOptGroup,
});

/** The props of all parts by name, such as `NativeSelect["TriggerProps"]`. */
export type NativeSelect = {
  Props: NativeSelectRootProps;
  RootProps: NativeSelectRootProps;
  TriggerProps: NativeSelectTriggerProps;
  IndicatorProps: NativeSelectIndicatorSpanProps;
  OptionProps: NativeSelectOptionProps;
  OptGroupProps: NativeSelectOptGroupProps;
};

export {
  NativeSelectRoot,
  NativeSelectTrigger,
  NativeSelectIndicator,
  NativeSelectOption,
  NativeSelectOptGroup,
  NativeSelectContext,
} from "./native-select.tsx";
export type {
  NativeSelectItem,
  NativeSelectRootProps,
  NativeSelectRootProps as NativeSelectProps,
  NativeSelectTriggerProps,
  NativeSelectIndicatorProps,
  NativeSelectIndicatorSpanProps,
  NativeSelectOptionProps,
  NativeSelectOptGroupProps,
  NativeSelectRenderProps,
} from "./native-select.tsx";

export { nativeSelectVariants } from "../../../styles/src/components/native-select/index.ts";

export type { NativeSelectVariants } from "../../../styles/src/components/native-select/index.ts";
