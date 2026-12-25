import { SwipeBackButton, SwipeBackLayer, SwipeBackPage, SwipeBackRoot, SwipeBackUnder } from "./swipe-back.tsx";
import type { SwipeBackButtonProps, SwipeBackLayerProps, SwipeBackPageProps, SwipeBackRootProps } from "./swipe-back.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const SwipeBack = Object.assign(SwipeBackRoot, {
  Root: SwipeBackRoot,
  Under: SwipeBackUnder,
  Page: SwipeBackPage,
  Button: SwipeBackButton,
  Layer: SwipeBackLayer,
});

export type SwipeBack = {
  Props: SwipeBackRootProps;
  RootProps: SwipeBackRootProps;
  UnderProps: SwipeBackPageProps;
  PageProps: SwipeBackPageProps;
  ButtonProps: SwipeBackButtonProps;
  LayerProps: SwipeBackLayerProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { SwipeBackRoot, SwipeBackUnder, SwipeBackPage, SwipeBackButton, SwipeBackLayer } from "./swipe-back.tsx";
export type { SwipeBackRootProps, SwipeBackRootProps as SwipeBackProps, SwipeBackPageProps, SwipeBackButtonProps, SwipeBackLayerProps } from "./swipe-back.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { swipeBackVariants } from "../../../styles/src/components/swipe-back/index.ts";

export type { SwipeBackVariants } from "../../../styles/src/components/swipe-back/index.ts";
