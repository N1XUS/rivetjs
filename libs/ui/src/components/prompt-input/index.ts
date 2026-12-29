import { PromptInputAction } from "./action.tsx";
import type { PromptInputActionProps } from "./action.tsx";
import {
  PromptInputAttachments,
  PromptInputContent,
  PromptInputFooter,
  PromptInputShell,
  PromptInputToolbar,
  PromptInputToolbarEnd,
  PromptInputToolbarStart,
} from "./layout.tsx";
import type { PromptInputAttachmentsProps } from "./layout.tsx";
import {
  PromptInputQueueItemAction,
  PromptInputQueueItemMore,
  PromptInputQueueItemRemove,
} from "./queue-buttons.tsx";
import {
  PromptInputQueue,
  PromptInputQueueItem,
  PromptInputQueueItemActions,
  PromptInputQueueItemAttachments,
  PromptInputQueueItemAttachmentsOverflow,
  PromptInputQueueItemBody,
  PromptInputQueueItemContent,
  PromptInputQueueItemDescription,
  PromptInputQueueItemHandle,
  PromptInputQueueItemIcon,
  PromptInputQueueList,
} from "./queue.tsx";
import type { PromptInputQueueItemAttachmentsOverflowProps, PromptInputQueueProps } from "./queue.tsx";
import { PromptInputRoot } from "./root.tsx";
import type { PromptInputRootProps } from "./root.tsx";
import { PromptInputSend } from "./send.tsx";
import type { PromptInputSendProps } from "./send.tsx";
import { PromptInputTextArea } from "./textarea.tsx";
import type { PromptInputTextAreaProps } from "./textarea.tsx";
import type { PartProps } from "../../utils/part-props.ts";

const PromptInputQueueItemCompound = Object.assign(PromptInputQueueItem, {
  Handle: PromptInputQueueItemHandle,
  Body: PromptInputQueueItemBody,
  Icon: PromptInputQueueItemIcon,
  Content: PromptInputQueueItemContent,
  Description: PromptInputQueueItemDescription,
  Attachments: PromptInputQueueItemAttachments,
  AttachmentsOverflow: PromptInputQueueItemAttachmentsOverflow,
  Actions: PromptInputQueueItemActions,
  Action: PromptInputQueueItemAction,
  Remove: PromptInputQueueItemRemove,
  More: PromptInputQueueItemMore,
});

const PromptInputQueueCompound = Object.assign(PromptInputQueue, {
  List: PromptInputQueueList,
  Item: PromptInputQueueItemCompound,
});

/** The composer of a chat: a field that grows, a toolbar, Send that turns into Stop, files and a queue. */
export const PromptInput = Object.assign(PromptInputRoot, {
  Root: PromptInputRoot,
  Shell: PromptInputShell,
  Content: PromptInputContent,
  Attachments: PromptInputAttachments,
  TextArea: PromptInputTextArea,
  Toolbar: PromptInputToolbar,
  ToolbarStart: PromptInputToolbarStart,
  ToolbarEnd: PromptInputToolbarEnd,
  Action: PromptInputAction,
  Send: PromptInputSend,
  Footer: PromptInputFooter,
  Queue: PromptInputQueueCompound,
});

/** Props of the parts that are plain boxes. */
export type PromptInputPartProps = PartProps<"div">;

/** The props of the parts by name, such as `PromptInput["SendProps"]`. */
export type PromptInput = {
  Props: PromptInputRootProps;
  RootProps: PromptInputRootProps;
  PartProps: PromptInputPartProps;
  AttachmentsProps: PromptInputAttachmentsProps;
  TextAreaProps: PromptInputTextAreaProps;
  ActionProps: PromptInputActionProps;
  SendProps: PromptInputSendProps;
  QueueProps: PromptInputQueueProps;
  QueueItemAttachmentsOverflowProps: PromptInputQueueItemAttachmentsOverflowProps;
};

export { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
export type { PromptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
export { PromptInputAction } from "./action.tsx";
export type { PromptInputActionProps } from "./action.tsx";
export type { PromptInputLayout, PromptInputStatus } from "./context.ts";
export {
  PromptInputAttachments,
  PromptInputContent,
  PromptInputFooter,
  PromptInputShell,
  PromptInputToolbar,
  PromptInputToolbarEnd,
  PromptInputToolbarStart,
} from "./layout.tsx";
export type { PromptInputAttachmentsProps } from "./layout.tsx";
export {
  PromptInputQueueItemAction,
  PromptInputQueueItemMore,
  PromptInputQueueItemRemove,
} from "./queue-buttons.tsx";
export {
  PromptInputQueue,
  PromptInputQueueItem,
  PromptInputQueueItemActions,
  PromptInputQueueItemAttachments,
  PromptInputQueueItemAttachmentsOverflow,
  PromptInputQueueItemBody,
  PromptInputQueueItemContent,
  PromptInputQueueItemDescription,
  PromptInputQueueItemHandle,
  PromptInputQueueItemIcon,
  PromptInputQueueList,
} from "./queue.tsx";
export type {
  PromptInputQueueItemAttachmentsOverflowProps,
  PromptInputQueueItemHandleProps,
  PromptInputQueueItemIconProps,
  PromptInputQueueProps,
} from "./queue.tsx";
export { PromptInputRoot } from "./root.tsx";
export type { PromptInputRootProps, PromptInputRootProps as PromptInputProps } from "./root.tsx";
export { PromptInputSend } from "./send.tsx";
export type { PromptInputSendProps } from "./send.tsx";
export { PromptInputTextArea } from "./textarea.tsx";
export type { PromptInputTextAreaProps } from "./textarea.tsx";
