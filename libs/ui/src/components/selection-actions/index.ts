import {
  SelectionActionsAction,
  SelectionActionsBar,
  SelectionActionsContent,
  SelectionActionsRoot,
} from "./selection-actions.tsx";
import type { SelectionActionsActionProps, SelectionActionsRootProps } from "./selection-actions.tsx";

/** A text of which people press a sentence, or select any words, and choose what to do with them. */
export const SelectionActions = Object.assign(SelectionActionsRoot, {
  Root: SelectionActionsRoot,
  Content: SelectionActionsContent,
  Bar: SelectionActionsBar,
  Action: SelectionActionsAction,
});

/** The props of the parts by name, such as `SelectionActions["ActionProps"]`. */
export type SelectionActions = {
  Props: SelectionActionsRootProps;
  RootProps: SelectionActionsRootProps;
  ActionProps: SelectionActionsActionProps;
};

export {
  SelectionActionsAction,
  SelectionActionsBar,
  SelectionActionsContent,
  SelectionActionsRoot,
  useSelectionActions,
} from "./selection-actions.tsx";
export type { PickedText } from "@rivetjs/cdk/selection-actions";
export type {
  SelectionActionsActionProps,
  SelectionActionsRootProps,
  SelectionActionsRootProps as SelectionActionsProps,
  SelectionActionsState,
} from "./selection-actions.tsx";

export { selectionActionsVariants } from "../../../styles/src/components/selection-actions/index.ts";

export type { SelectionActionsVariants } from "../../../styles/src/components/selection-actions/index.ts";
