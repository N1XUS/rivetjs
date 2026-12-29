import { LayeredCardClose } from "./close.tsx";
import type { LayeredCardCloseProps } from "./close.tsx";
import type { LayeredCardLabels } from "./labels.ts";
import { LayeredCardBack, LayeredCardCard } from "./layers.tsx";
import type { LayeredCardBackProps, LayeredCardCardProps } from "./layers.tsx";
import { LayeredCardRoot } from "./root.tsx";
import type { LayeredCardRootProps } from "./root.tsx";
import { LayeredCardArrow, LayeredCardHandle, LayeredCardLabel } from "./title-parts.tsx";
import { LayeredCardTitle, LayeredCardTrigger } from "./title.tsx";
import type { LayeredCardTitleProps, LayeredCardTriggerProps } from "./title.tsx";

/** A card that scrolls over a layer that stays. */
export const LayeredCard = Object.assign(LayeredCardRoot, {
  Root: LayeredCardRoot,
  Back: LayeredCardBack,
  Card: LayeredCardCard,
  Title: LayeredCardTitle,
  Trigger: LayeredCardTrigger,
  Handle: LayeredCardHandle,
  Label: LayeredCardLabel,
  Arrow: LayeredCardArrow,
  Close: LayeredCardClose,
});

/** The props of the parts under one name, for apps that wrap them. */
export type LayeredCard = {
  /** Those of the whole, for the short way to write it. */
  Props: LayeredCardRootProps;
  /** Those of the whole, under the name of its part. */
  RootProps: LayeredCardRootProps;
  /** Those of the layer that stays. */
  BackProps: LayeredCardBackProps;
  /** Those of the card over it. */
  CardProps: LayeredCardCardProps;
  /** Those of the heading of the card. */
  TitleProps: LayeredCardTitleProps;
  /** Those of the button that opens the card. */
  TriggerProps: LayeredCardTriggerProps;
  /** Those of the button that brings it back. */
  CloseProps: LayeredCardCloseProps;
  /** The words, to replace with yours. */
  Labels: LayeredCardLabels;
};

export { layeredCardVariants } from "../../../styles/src/components/layered-card/index.ts";
export type { LayeredCardVariants } from "../../../styles/src/components/layered-card/index.ts";
export * from "./close.tsx";
export { useLayeredCard } from "./context.ts";
export type { LayeredCardState } from "./context.ts";
export type { LayeredCardLabels } from "./labels.ts";
export * from "./layers.tsx";
export * from "./root.tsx";
export type { LayeredCardRootProps as LayeredCardProps } from "./root.tsx";
export * from "./title-parts.tsx";
export * from "./title.tsx";
export type { LayeredCardPosition, LayeredCardProgress } from "@rivetjs/cdk/layered-card";
