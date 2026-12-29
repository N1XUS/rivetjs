// Ported from HeroUI v3.2.6 packages/react/src/components/date-field/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  DateInputGroupInput,
  DateInputGroupInputContainer,
  DateInputGroupPrefix,
  DateInputGroupRoot,
  DateInputGroupSegment,
  DateInputGroupSuffix,
} from "../date-input-group/index.ts";
import type {
  DateInputGroupInputContainerProps,
  DateInputGroupInputProps,
  DateInputGroupPrefixProps,
  DateInputGroupRootProps,
  DateInputGroupSegmentProps,
  DateInputGroupSuffixProps,
} from "../date-input-group/index.ts";

import { DateFieldRoot } from "./date-field.tsx";
import type { DateFieldRootProps } from "./date-field.tsx";

/** A date to type part by part: day, month and year. */
export const DateField = Object.assign(DateFieldRoot, {
  Root: DateFieldRoot,
  Group: DateInputGroupRoot,
  Input: DateInputGroupInput,
  InputContainer: DateInputGroupInputContainer,
  Segment: DateInputGroupSegment,
  Prefix: DateInputGroupPrefix,
  Suffix: DateInputGroupSuffix,
});

/** The props of all parts by name, such as `DateField["GroupProps"]`. */
export type DateField = {
  Props: DateFieldRootProps;
  RootProps: DateFieldRootProps;
  GroupProps: DateInputGroupRootProps;
  InputProps: DateInputGroupInputProps;
  InputContainerProps: DateInputGroupInputContainerProps;
  SegmentProps: DateInputGroupSegmentProps;
  PrefixProps: DateInputGroupPrefixProps;
  SuffixProps: DateInputGroupSuffixProps;
};

export { DateFieldRoot };

export type { DateFieldRootProps, DateFieldRootProps as DateFieldProps } from "./date-field.tsx";

export { dateFieldVariants } from "../../../styles/src/components/date-field/index.ts";

export type { DateFieldVariants } from "../../../styles/src/components/date-field/index.ts";
