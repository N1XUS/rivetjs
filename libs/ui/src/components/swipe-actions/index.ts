import { SwipeActionsAction, SwipeActionsContent, SwipeActionsEnd, SwipeActionsRoot, SwipeActionsStart } from "./swipe-actions.tsx";
import type { SwipeActionsActionProps, SwipeActionsContentProps, SwipeActionsRootProps, SwipeActionsSideProps } from "./swipe-actions.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const SwipeActions = Object.assign(SwipeActionsRoot, {
  Root: SwipeActionsRoot,
  Start: SwipeActionsStart,
  End: SwipeActionsEnd,
  Action: SwipeActionsAction,
  Content: SwipeActionsContent,
});

export type SwipeActions = {
  Props: SwipeActionsRootProps;
  RootProps: SwipeActionsRootProps;
  StartProps: SwipeActionsSideProps;
  EndProps: SwipeActionsSideProps;
  ActionProps: SwipeActionsActionProps;
  ContentProps: SwipeActionsContentProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { SwipeActionsRoot, SwipeActionsStart, SwipeActionsEnd, SwipeActionsAction, SwipeActionsContent } from "./swipe-actions.tsx";
export type {
  SwipeActionsRootProps,
  SwipeActionsRootProps as SwipeActionsProps,
  SwipeActionsSideProps,
  SwipeActionsActionProps,
  SwipeActionsContentProps,
} from "./swipe-actions.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { swipeActionsVariants } from "../../../styles/src/components/swipe-actions/index.ts";

export type { SwipeActionsVariants } from "../../../styles/src/components/swipe-actions/index.ts";
