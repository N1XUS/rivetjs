import {
  MorphClose,
  MorphCollapsedContent,
  MorphExpandedContent,
  MorphRoot,
  MorphTrigger,
} from "./morph.tsx";
import type {
  MorphCloseProps,
  MorphCollapsedContentProps,
  MorphExpandedContentProps,
  MorphRootProps,
  MorphTriggerProps,
} from "./morph.tsx";

/** A pill that grows into a panel where it stands, and shrinks back. */
export const Morph = Object.assign(MorphRoot, {
  Root: MorphRoot,
  CollapsedContent: MorphCollapsedContent,
  ExpandedContent: MorphExpandedContent,
  Trigger: MorphTrigger,
  Close: MorphClose,
});

/** The props of all parts by name, such as `Morph["ExpandedContentProps"]`. */
export type Morph = {
  Props: MorphRootProps;
  RootProps: MorphRootProps;
  CollapsedContentProps: MorphCollapsedContentProps;
  ExpandedContentProps: MorphExpandedContentProps;
  TriggerProps: MorphTriggerProps;
  CloseProps: MorphCloseProps;
};

export {
  MorphRoot,
  MorphCollapsedContent,
  MorphExpandedContent,
  MorphTrigger,
  MorphClose,
  MorphContext,
  useMorph,
} from "./morph.tsx";
export type {
  MorphRootProps,
  MorphRootProps as MorphProps,
  MorphCollapsedContentProps,
  MorphExpandedContentProps,
  MorphTriggerProps,
  MorphCloseProps,
  MorphAnimation,
  MorphDirection,
  UseMorphReturn,
} from "./morph.tsx";

export { morphVariants } from "../../../styles/src/components/morph/index.ts";

export type { MorphVariants } from "../../../styles/src/components/morph/index.ts";
