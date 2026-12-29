import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Trash2 } from "lucide";

import { undoBarVariants } from "../../../styles/src/components/undo-bar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { useBar } from "./context.ts";

const SLOTS = undoBarVariants();

/** What an app can pass to the row. */
export interface UndoBarContentProps extends PartProps<"div"> {
  /** What the row shows, with an `UndoBar.Trigger` in it. */
  children?: Content;
}

/** The row as it is while nothing is deleted. */
export const UndoBarContent = (props: UndoBarContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="undo-bar-content"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.content, local.class)}
      data-undo-content=""
    >
      {local.children}
    </div>
  );
};

/** What an app can pass to the button that deletes the row: everything of `Button`. */
export interface UndoBarTriggerProps extends Omit<ButtonRootProps, "class"> {
  /** Say what it deletes: "Delete Harbour photos". */
  "aria-label"?: string;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Deletes the row. A button with a bin, unless `children` say otherwise. */
export const UndoBarTrigger = (props: UndoBarTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPress"]);
  const bar = useBar("UndoBar.Trigger");
  return (
    <ButtonRoot
      isIconOnly
      variant="ghost"
      data-slot="undo-bar-trigger"
      {...rest}
      class={composeSlotClassName(SLOTS.trigger, local.class)}
      data-undo-trigger=""
      onPress={(event) => {
        local.onPress?.(event);
        bar.controls.remove();
      }}
    >
      {local.children ?? <Icon icon={Trash2} />}
    </ButtonRoot>
  );
};
