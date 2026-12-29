import { TourActions, TourBack, TourClose, TourDots, TourNext } from "./controls.tsx";
import type { TourActionsProps, TourButtonProps, TourDotsProps } from "./controls.tsx";
import { TourRoot } from "./root.tsx";
import type { TourRootProps } from "./root.tsx";
import { TourContent, TourStepPart, TourText, TourTitle } from "./words.tsx";
import type { TourContentProps, TourStepPartProps, TourTextProps, TourTitleProps } from "./words.tsx";

/** A tour of a page: a light that walks from control to control with a note beside it. */
export const Tour = Object.assign(TourRoot, {
  Root: TourRoot,
  Step: TourStepPart,
  Title: TourTitle,
  Text: TourText,
  Content: TourContent,
  Actions: TourActions,
  Dots: TourDots,
  Back: TourBack,
  Next: TourNext,
  Close: TourClose,
});

/** The props of all parts by name, such as `Tour["RootProps"]`. */
export type Tour = {
  Props: TourRootProps;
  RootProps: TourRootProps;
  StepProps: TourStepPartProps;
  TitleProps: TourTitleProps;
  TextProps: TourTextProps;
  ContentProps: TourContentProps;
  ActionsProps: TourActionsProps;
  DotsProps: TourDotsProps;
  BackProps: TourButtonProps;
  NextProps: TourButtonProps;
  CloseProps: TourButtonProps;
};

export { tourVariants } from "../../../styles/src/components/tour/index.ts";
export type { TourVariants } from "../../../styles/src/components/tour/index.ts";
export { useTour } from "./context.ts";
export type { TourState, TourStep } from "./context.ts";
export * from "./controls.tsx";
export type { TourLabels } from "./labels.ts";
export * from "./root.tsx";
export type { TourRootProps as TourProps } from "./root.tsx";
export type { TourEndReason } from "./run.ts";
export * from "./words.tsx";
