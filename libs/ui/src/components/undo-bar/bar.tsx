import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps } from "@rivetjs/cdk/button";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { undoBarVariants } from "../../../styles/src/components/undo-bar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { useBar } from "./context.ts";

const SLOTS = undoBarVariants();

/** What an app can pass to the bar. `children`: your own parts, in place of ring, label and button. */
export type UndoBarBarProps = PartProps<"div">;

/** The bar. As wide as what is in it; the surface follows. */
export const UndoBarBar = (props: UndoBarBarProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const bar = useBar("UndoBar.Bar");
  return (
    <div
      role="group"
      aria-label={bar.announcement()}
      data-slot="undo-bar-pill"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.pill, local.class)}
      data-undo-pill=""
    >
      {local.children ?? (
        <>
          <UndoBarRing />
          <UndoBarLabel />
          <UndoBarUndo />
        </>
      )}
    </div>
  );
};

/** What an app can pass to the ring: its size and its look. */
export type UndoBarRingProps = ElementProps<"svg">;

/** The clock: a circle whose line runs back with the time. Without it the bar waits just as long. */
export const UndoBarRing = (props: UndoBarRingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <svg
      data-slot="undo-bar-ring"
      aria-hidden="true"
      {...rest}
      class={composeSlotClassName(SLOTS.ring, local.class)}
      fill="none"
      viewBox="0 0 20 20"
    >
      <circle class={SLOTS.track()} cx="10" cy="10" r="8" />
      <circle class={SLOTS.time()} cx="10" cy="10" data-undo-ring="" r="8" />
    </svg>
  );
};

/** What an app can pass to the text of the bar. */
export interface UndoBarLabelProps extends PartProps<"span"> {
  /** Another text, such as the name of what was deleted. @default labels.deleted */
  children?: Content;
}

/** The text of the bar, which says what happened: "Deleted". */
export const UndoBarLabel = (props: UndoBarLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const bar = useBar("UndoBar.Label");
  return (
    <span
      dir="auto"
      data-slot="undo-bar-label"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.label, local.class)}
    >
      {local.children ?? bar.word("deleted")}
    </span>
  );
};

/** What an app can pass to the buttons of the bar. */
export interface UndoBarButtonProps extends Omit<ButtonProps, "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Another text or an icon. @default the word of `labels` */
  children?: Content;
}

/** Takes the deletion back. The cdk Button: of two quick taps Safari sends the first one no `click`, its press sends it itself. */
export const UndoBarUndo = (props: UndoBarButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPress"]);
  const bar = useBar("UndoBar.Undo");
  return (
    <Button
      data-slot="undo-bar-undo"
      {...rest}
      class={composeSlotClassName(SLOTS.undo, local.class)}
      data-undo-button=""
      onPress={(event) => {
        local.onPress?.(event);
        bar.controls.undo();
      }}
    >
      {local.children ?? bar.word("undo")}
    </Button>
  );
};

/** Deletes at once, for people who do not want to wait. */
export const UndoBarCommit = (props: UndoBarButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPress"]);
  const bar = useBar("UndoBar.Commit");
  return (
    <Button
      data-slot="undo-bar-commit"
      {...rest}
      class={composeSlotClassName(SLOTS.commit, local.class)}
      onPress={(event) => {
        local.onPress?.(event);
        bar.controls.commit();
      }}
    >
      {local.children ?? bar.word("commit")}
    </Button>
  );
};
