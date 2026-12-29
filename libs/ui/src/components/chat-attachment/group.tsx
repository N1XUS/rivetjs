import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chatAttachmentVariants } from "../../../styles/src/components/chat-attachment/index.ts";
import { AttachmentList } from "../../utils/attachment-list.tsx";
import type { AttachmentItemsProps } from "../../utils/attachment-list.tsx";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";

const SLOTS = chatAttachmentVariants();

/** Props of the files of a message. */
export interface ChatAttachmentGroupProps<T = unknown> extends ElementProps<"div">, AttachmentItemsProps<T> {
  /** Names the group for screen readers. @default "Attachments" */
  "aria-label"?: string;
}

/** The files of a message, which wrap. With `items` they move when one comes or goes. */
export const ChatAttachmentGroup = <T = unknown,>(props: ChatAttachmentGroupProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as ChatAttachmentGroupProps, [
    "class",
    "children",
    "items",
    "getKey",
    "isAnimated",
  ]);
  return (
    <div
      class={composeSlotClassName(SLOTS.group, local.class)}
      role="group"
      aria-label="Attachments"
      data-slot="chat-attachment-group"
      {...rest}
    >
      <AttachmentList
        class={SLOTS.groupList()}
        frame="[data-slot='chat-attachment-group']"
        items={local.items}
        getKey={local.getKey}
        isAnimated={local.isAnimated}
      >
        {local.children as never}
      </AttachmentList>
    </div>
  );
};
