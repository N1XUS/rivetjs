import {
  SwipeActionsAction,
  SwipeActionsContent,
  SwipeActionsEnd,
  SwipeActionsRoot,
  SwipeActionsStart,
} from "./swipe-actions.tsx";
import type {
  SwipeActionsActionProps,
  SwipeActionsContentProps,
  SwipeActionsRootProps,
  SwipeActionsSideProps,
} from "./swipe-actions.tsx";

/** A row of a list that slides aside and shows actions, such as archive or delete. */
export const SwipeActions = Object.assign(SwipeActionsRoot, {
  Root: SwipeActionsRoot,
  Start: SwipeActionsStart,
  End: SwipeActionsEnd,
  Action: SwipeActionsAction,
  Content: SwipeActionsContent,
});

/** The props of all parts by name, such as `SwipeActions["ActionProps"]`. */
export type SwipeActions = {
  Props: SwipeActionsRootProps;
  RootProps: SwipeActionsRootProps;
  StartProps: SwipeActionsSideProps;
  EndProps: SwipeActionsSideProps;
  ActionProps: SwipeActionsActionProps;
  ContentProps: SwipeActionsContentProps;
};

export {
  SwipeActionsRoot,
  SwipeActionsStart,
  SwipeActionsEnd,
  SwipeActionsAction,
  SwipeActionsContent,
  useSwipeActions,
} from "./swipe-actions.tsx";
export type {
  SwipeActionsRootProps,
  SwipeActionsRootProps as SwipeActionsProps,
  SwipeActionsSideProps,
  SwipeActionsActionProps,
  SwipeActionsContentProps,
  SwipeActionsState,
} from "./swipe-actions.tsx";

export { swipeActionsVariants } from "../../../styles/src/components/swipe-actions/index.ts";

export type { SwipeActionsVariants } from "../../../styles/src/components/swipe-actions/index.ts";
