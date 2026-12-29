// Ported from HeroUI v3.2.6 packages/react/src/components/time-field/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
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

import { TimeFieldRoot } from "./time-field.tsx";
import type { TimeFieldRootProps } from "./time-field.tsx";

/** A time to type part by part: hour, minute and, where asked for, second. */
export const TimeField = Object.assign(TimeFieldRoot, {
  Root: TimeFieldRoot,
  Group: DateInputGroupRoot,
  Input: DateInputGroupInput,
  InputContainer: DateInputGroupInputContainer,
  Segment: DateInputGroupSegment,
  Prefix: DateInputGroupPrefix,
  Suffix: DateInputGroupSuffix,
});

/** The props of all parts by name, such as `TimeField["GroupProps"]`. */
export type TimeField = {
  Props: TimeFieldRootProps;
  RootProps: TimeFieldRootProps;
  GroupProps: DateInputGroupRootProps;
  InputProps: DateInputGroupInputProps;
  InputContainerProps: DateInputGroupInputContainerProps;
  SegmentProps: DateInputGroupSegmentProps;
  PrefixProps: DateInputGroupPrefixProps;
  SuffixProps: DateInputGroupSuffixProps;
};

export { TimeFieldRoot };

export type { TimeFieldRootProps, TimeFieldRootProps as TimeFieldProps } from "./time-field.tsx";

export { timeFieldVariants } from "../../../styles/src/components/time-field/index.ts";

export type { TimeFieldVariants } from "../../../styles/src/components/time-field/index.ts";
