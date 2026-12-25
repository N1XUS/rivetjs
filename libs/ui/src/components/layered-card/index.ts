import { LayeredCardBack, LayeredCardCard, LayeredCardClose, LayeredCardRoot, LayeredCardTitle } from "./layered-card.tsx";
import type {
  LayeredCardBackProps,
  LayeredCardCardProps,
  LayeredCardCloseProps,
  LayeredCardLabels,
  LayeredCardRootProps,
  LayeredCardTitleProps,
} from "./layered-card.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const LayeredCard = Object.assign(LayeredCardRoot, {
  Root: LayeredCardRoot,
  Back: LayeredCardBack,
  Card: LayeredCardCard,
  Title: LayeredCardTitle,
  Close: LayeredCardClose,
});

export type LayeredCard = {
  Props: LayeredCardRootProps;
  RootProps: LayeredCardRootProps;
  BackProps: LayeredCardBackProps;
  CardProps: LayeredCardCardProps;
  TitleProps: LayeredCardTitleProps;
  CloseProps: LayeredCardCloseProps;
  Labels: LayeredCardLabels;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { LayeredCardRoot, LayeredCardBack, LayeredCardCard, LayeredCardTitle, LayeredCardClose } from "./layered-card.tsx";
export type {
  LayeredCardRootProps,
  LayeredCardRootProps as LayeredCardProps,
  LayeredCardBackProps,
  LayeredCardCardProps,
  LayeredCardTitleProps,
  LayeredCardCloseProps,
  LayeredCardLabels,
  LayeredCardPosition,
  LayeredCardProgress,
} from "./layered-card.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { layeredCardVariants } from "../../../styles/src/components/layered-card/index.ts";

export type { LayeredCardVariants } from "../../../styles/src/components/layered-card/index.ts";
