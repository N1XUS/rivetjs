import { UndoBarBar, UndoBarCommit, UndoBarLabel, UndoBarRing, UndoBarUndo } from "./bar.tsx";
import { UndoBarError } from "./error.tsx";
import { UndoBarContent, UndoBarTrigger } from "./row.tsx";
import { UndoBarRoot } from "./undo-bar.tsx";

/** A list row that folds into a small bar when it is deleted, and waits there for a change of mind. */
export const UndoBar = Object.assign(UndoBarRoot, {
  Root: UndoBarRoot,
  Content: UndoBarContent,
  Trigger: UndoBarTrigger,
  Bar: UndoBarBar,
  Ring: UndoBarRing,
  Label: UndoBarLabel,
  Undo: UndoBarUndo,
  Commit: UndoBarCommit,
  Error: UndoBarError,
});

export type { UndoBarState } from "@rivetjs/cdk/undo-bar";
export { undoBarVariants } from "../../../styles/src/components/undo-bar/index.ts";
export type { UndoBarVariants } from "../../../styles/src/components/undo-bar/index.ts";
export { UndoBarBar, UndoBarCommit, UndoBarLabel, UndoBarRing, UndoBarUndo } from "./bar.tsx";
export type { UndoBarBarProps, UndoBarButtonProps, UndoBarLabelProps, UndoBarRingProps } from "./bar.tsx";
export { useUndoBar } from "./context.ts";
export type { UndoBarControls } from "./context.ts";
export { UndoBarError } from "./error.tsx";
export type { UndoBarErrorProps, UndoBarErrorState } from "./error.tsx";
export type { UndoBarLabels } from "./labels.ts";
export { UndoBarContent, UndoBarTrigger } from "./row.tsx";
export type { UndoBarContentProps, UndoBarTriggerProps } from "./row.tsx";
export { UndoBarRoot } from "./undo-bar.tsx";
export type { UndoBarRootProps, UndoBarRootProps as UndoBarProps } from "./undo-bar.tsx";
