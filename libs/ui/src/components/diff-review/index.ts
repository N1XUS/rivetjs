import { DiffReviewContent, DiffReviewLine } from "./content.tsx";
import type { DiffReviewContentProps, DiffReviewLineProps } from "./content.tsx";
import { DiffReviewCount, DiffReviewFile, DiffReviewHeader, DiffReviewMark } from "./header.tsx";
import { DiffReviewRoot } from "./root.tsx";
import type { DiffReviewRootProps } from "./root.tsx";

/** The changes of a file, each one kept or undone. */
export const DiffReview = Object.assign(DiffReviewRoot, {
  Root: DiffReviewRoot,
  Header: DiffReviewHeader,
  Mark: DiffReviewMark,
  File: DiffReviewFile,
  Count: DiffReviewCount,
  Content: DiffReviewContent,
  Line: DiffReviewLine,
});

/** The props of the parts by name, such as `DiffReview["LineProps"]`. */
export type DiffReview = {
  Props: DiffReviewRootProps;
  RootProps: DiffReviewRootProps;
  ContentProps: DiffReviewContentProps;
  LineProps: DiffReviewLineProps;
};

export { diffReviewVariants } from "../../../styles/src/components/diff-review/index.ts";
export type { DiffReviewVariants } from "../../../styles/src/components/diff-review/index.ts";
export type { DiffReviewState } from "./answers.ts";
export { DiffReviewContent, DiffReviewLine } from "./content.tsx";
export type { DiffReviewContentProps, DiffReviewLineProps, DiffReviewLineState } from "./content.tsx";
export { useDiffReview } from "./context.ts";
export { DiffReviewCount, DiffReviewFile, DiffReviewHeader, DiffReviewMark } from "./header.tsx";
export type { DiffReviewLabels } from "./labels.ts";
export { DiffReviewRoot } from "./root.tsx";
export type { DiffReviewRootProps, DiffReviewRootProps as DiffReviewProps } from "./root.tsx";
export type { DiffReviewMarkProps } from "./header.tsx";
