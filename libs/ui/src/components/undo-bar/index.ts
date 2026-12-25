import { UndoBarRoot, UndoBarContent, UndoBarTrigger } from "./undo-bar.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const UndoBar = Object.assign(UndoBarRoot, {
  Root: UndoBarRoot,
  Content: UndoBarContent,
  Trigger: UndoBarTrigger,
});

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { UndoBarRoot, UndoBarContent, UndoBarTrigger } from "./undo-bar.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { undoBarVariants } from "../../../styles/src/components/undo-bar/index.ts";

export type { UndoBarVariants } from "../../../styles/src/components/undo-bar/index.ts";
