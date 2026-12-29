import {
  SlideToConfirmAction,
  SlideToConfirmContent,
  SlideToConfirmLabel,
  SlideToConfirmThumb,
} from "./content.tsx";
import type {
  SlideToConfirmActionProps,
  SlideToConfirmContentProps,
  SlideToConfirmLabelProps,
  SlideToConfirmThumbProps,
} from "./content.tsx";
import { SlideToConfirmResult } from "./result.tsx";
import type { SlideToConfirmResultProps } from "./result.tsx";
import { SlideToConfirmRoot } from "./root.tsx";
import type { SlideToConfirmRootProps } from "./root.tsx";

/** A slider that confirms at its end, waits for a promise and shows the answer. */
export const SlideToConfirm = Object.assign(SlideToConfirmRoot, {
  Root: SlideToConfirmRoot,
  Content: SlideToConfirmContent,
  Label: SlideToConfirmLabel,
  Action: SlideToConfirmAction,
  Thumb: SlideToConfirmThumb,
  Result: SlideToConfirmResult,
});

/** The props of the parts by name, such as `SlideToConfirm["ThumbProps"]`. */
export type SlideToConfirm = {
  Props: SlideToConfirmRootProps;
  RootProps: SlideToConfirmRootProps;
  ContentProps: SlideToConfirmContentProps;
  LabelProps: SlideToConfirmLabelProps;
  ActionProps: SlideToConfirmActionProps;
  ThumbProps: SlideToConfirmThumbProps;
  ResultProps: SlideToConfirmResultProps;
};

export { slideToConfirmVariants } from "../../../styles/src/components/slide-to-confirm/index.ts";
export type { SlideToConfirmVariants } from "../../../styles/src/components/slide-to-confirm/index.ts";
export type { SlideToConfirmState } from "@rivetjs/cdk/slide-to-confirm";
export {
  SlideToConfirmAction,
  SlideToConfirmContent,
  SlideToConfirmLabel,
  SlideToConfirmThumb,
} from "./content.tsx";
export type {
  SlideToConfirmActionProps,
  SlideToConfirmContentProps,
  SlideToConfirmLabelProps,
  SlideToConfirmThumbProps,
} from "./content.tsx";
export { useSlideToConfirm } from "./context.ts";
export type { SlideToConfirmSlide } from "./context.ts";
export type { SlideToConfirmLabels } from "./labels.ts";
export { SlideToConfirmResult } from "./result.tsx";
export type { SlideToConfirmResultProps } from "./result.tsx";
export { SlideToConfirmRoot } from "./root.tsx";
export type { SlideToConfirmRootProps, SlideToConfirmRootProps as SlideToConfirmProps } from "./root.tsx";
