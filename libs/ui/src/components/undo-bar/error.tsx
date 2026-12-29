import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { undoBarVariants } from "../../../styles/src/components/undo-bar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useBar } from "./context.ts";

const SLOTS = undoBarVariants();

/** What a function child of `UndoBar.Error` gets. */
export interface UndoBarErrorState {
  /** What `onCommit` was rejected with. */
  error: () => unknown;
  /** Folds the row again. The clock starts anew, so it can still be taken back. */
  retry: () => void;
  /** Takes the message away, the row stays. */
  dismiss: () => void;
}

/** What an app can pass to the message of a failed deletion. */
export interface UndoBarErrorProps extends ElementProps<"div"> {
  /** Your own message, as a function with the reason and a way to try again. @default labels.failed */
  children?: PartChildren<UndoBarErrorState>;
}

/** Stands below the row while a deletion has failed, in place of the line we write there. `labels.failed` is still read out. */
export const UndoBarError = (props: UndoBarErrorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const bar = useBar("UndoBar.Error");
  const state: UndoBarErrorState = {
    error: bar.controls.error,
    retry: bar.controls.remove,
    dismiss: bar.dismiss,
  };
  /** Our message, or the one of the app. One binding: a resumed page would write the text into the comment of an empty branch. */
  const content = (): Content =>
    local.children === undefined ? bar.failure() : renderChildren(local.children, state);
  return (
    <div
      data-slot="undo-bar-error"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.error, local.class)}
      data-undo-error=""
    >
      {content()}
    </div>
  );
};
