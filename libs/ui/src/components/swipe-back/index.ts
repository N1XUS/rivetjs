import {
  SwipeBackButton,
  SwipeBackLayer,
  SwipeBackPage,
  SwipeBackRoot,
  SwipeBackUnder,
} from "./swipe-back.tsx";
import type {
  SwipeBackButtonProps,
  SwipeBackLayerProps,
  SwipeBackPageProps,
  SwipeBackRootProps,
} from "./swipe-back.tsx";

/** A page that is swiped aside to go back to the one below it. */
export const SwipeBack = Object.assign(SwipeBackRoot, {
  Root: SwipeBackRoot,
  Under: SwipeBackUnder,
  Page: SwipeBackPage,
  Button: SwipeBackButton,
  Layer: SwipeBackLayer,
});

/** The props of all parts by name, such as `SwipeBack["LayerProps"]`. */
export type SwipeBack = {
  Props: SwipeBackRootProps;
  RootProps: SwipeBackRootProps;
  UnderProps: SwipeBackPageProps;
  PageProps: SwipeBackPageProps;
  ButtonProps: SwipeBackButtonProps;
  LayerProps: SwipeBackLayerProps;
};

export {
  SwipeBackRoot,
  SwipeBackUnder,
  SwipeBackPage,
  SwipeBackButton,
  SwipeBackLayer,
  useSwipeBack,
} from "./swipe-back.tsx";
export type {
  SwipeBackRootProps,
  SwipeBackRootProps as SwipeBackProps,
  SwipeBackPageProps,
  SwipeBackButtonProps,
  SwipeBackLayerProps,
  SwipeBackState,
} from "./swipe-back.tsx";

export { swipeBackVariants } from "../../../styles/src/components/swipe-back/index.ts";

export type { SwipeBackVariants } from "../../../styles/src/components/swipe-back/index.ts";
