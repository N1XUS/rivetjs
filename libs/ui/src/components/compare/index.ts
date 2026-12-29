import {
  CompareAfter,
  CompareBefore,
  CompareDivider,
  CompareHandle,
  CompareLabel,
  CompareRoot,
  CompareThumb,
} from "./compare.tsx";
import type {
  CompareAfterProps,
  CompareBeforeProps,
  CompareDividerProps,
  CompareHandleProps,
  CompareLabelProps,
  CompareRootProps,
  CompareThumbProps,
} from "./compare.tsx";

/** Two versions of one thing over each other, with a divider to drag between them. */
export const Compare = Object.assign(CompareRoot, {
  Root: CompareRoot,
  Before: CompareBefore,
  After: CompareAfter,
  Handle: CompareHandle,
  Divider: CompareDivider,
  Thumb: CompareThumb,
  Label: CompareLabel,
});

/** The props of all parts by name, such as `Compare["LabelProps"]`. */
export type Compare = {
  Props: CompareRootProps;
  RootProps: CompareRootProps;
  BeforeProps: CompareBeforeProps;
  AfterProps: CompareAfterProps;
  HandleProps: CompareHandleProps;
  DividerProps: CompareDividerProps;
  ThumbProps: CompareThumbProps;
  LabelProps: CompareLabelProps;
};

export {
  CompareRoot,
  CompareBefore,
  CompareAfter,
  CompareHandle,
  CompareDivider,
  CompareThumb,
  CompareLabel,
} from "./compare.tsx";
export type {
  CompareRootProps,
  CompareRootProps as CompareProps,
  CompareBeforeProps,
  CompareAfterProps,
  CompareHandleProps,
  CompareDividerProps,
  CompareThumbProps,
  CompareLabelProps,
} from "./compare.tsx";
export {
  CompareContext,
  createCompareState,
  type CompareState,
  type CompareOrientation,
  type CompareMotionOptions,
} from "@rivetjs/cdk/compare";

export { compareVariants } from "../../../styles/src/components/compare/index.ts";

export type { CompareVariants } from "../../../styles/src/components/compare/index.ts";
