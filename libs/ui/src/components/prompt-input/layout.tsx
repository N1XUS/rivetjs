import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
import { AttachmentList } from "../../utils/attachment-list.tsx";
import type { AttachmentItemsProps } from "../../utils/attachment-list.tsx";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { plainPart } from "./part.tsx";

const SLOTS = promptInputVariants();

export const PromptInputShell = plainPart("shell", "prompt-input-shell");
export const PromptInputContent = plainPart("content", "prompt-input-content");
export const PromptInputToolbar = plainPart("toolbar", "prompt-input-toolbar");
export const PromptInputToolbarStart = plainPart("toolbarStart", "prompt-input-toolbar-start");
export const PromptInputToolbarEnd = plainPart("toolbarEnd", "prompt-input-toolbar-end");

/** Props of the row with files: the files and how one of them is drawn. */
export interface PromptInputAttachmentsProps<T = unknown>
  extends ElementProps<"div">, AttachmentItemsProps<T> {}

/** The files above the text: one row that scrolls sideways. Without files it takes no room. */
export const PromptInputAttachments = <T = unknown,>(props: PromptInputAttachmentsProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as PromptInputAttachmentsProps, [
    "class",
    "children",
    "items",
    "getKey",
    "isAnimated",
  ]);
  return (
    <div
      class={composeSlotClassName(SLOTS.attachments, local.class)}
      data-slot="prompt-input-attachments"
      {...rest}
      data-flight-row=""
    >
      <AttachmentList
        class={SLOTS.attachmentList()}
        frame="[data-slot='prompt-input-shell']"
        isRow
        items={local.items}
        getKey={local.getKey}
        isAnimated={local.isAnimated}
      >
        {local.children as never}
      </AttachmentList>
    </div>
  );
};

/** A line of small text under the composer. */
export const PromptInputFooter = (props: PartProps<"p">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <p class={composeSlotClassName(SLOTS.footer, local.class)} data-slot="prompt-input-footer" {...rest}>
      {local.children}
    </p>
  );
};
