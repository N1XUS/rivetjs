import { ChatAttachmentRoot } from "./attachment.tsx";
import type { ChatAttachmentRootProps } from "./attachment.tsx";
import {
  ChatAttachmentInputDropzone,
  ChatAttachmentInputRoot,
  ChatAttachmentInputTrigger,
} from "./input.tsx";
import type {
  ChatAttachmentInputDropzoneProps,
  ChatAttachmentInputRootProps,
  ChatAttachmentInputTriggerProps,
} from "./input.tsx";
import {
  ChatAttachmentIcon,
  ChatAttachmentInfo,
  ChatAttachmentName,
  ChatAttachmentPreview,
  ChatAttachmentRemove,
  ChatAttachmentSize,
} from "./parts.tsx";
import type { ChatAttachmentPartProps, ChatAttachmentRemoveProps } from "./parts.tsx";

/** One file of a prompt or a message. */
export const ChatAttachment = Object.assign(ChatAttachmentRoot, {
  Root: ChatAttachmentRoot,
  Preview: ChatAttachmentPreview,
  Icon: ChatAttachmentIcon,
  Info: ChatAttachmentInfo,
  Name: ChatAttachmentName,
  Size: ChatAttachmentSize,
  Remove: ChatAttachmentRemove,
});

/** The props of the parts of a file by name. */
export type ChatAttachment = {
  Props: ChatAttachmentRootProps;
  RootProps: ChatAttachmentRootProps;
  PartProps: ChatAttachmentPartProps;
  RemoveProps: ChatAttachmentRemoveProps;
};

/** Lets people pick files and drop them on a field. */
export const ChatAttachmentInput = Object.assign(ChatAttachmentInputRoot, {
  Root: ChatAttachmentInputRoot,
  Trigger: ChatAttachmentInputTrigger,
  Dropzone: ChatAttachmentInputDropzone,
});

/** The props of what picks and drops files, by name. */
export type ChatAttachmentInput = {
  Props: ChatAttachmentInputRootProps;
  RootProps: ChatAttachmentInputRootProps;
  TriggerProps: ChatAttachmentInputTriggerProps;
  DropzoneProps: ChatAttachmentInputDropzoneProps;
};

export { chatAttachmentVariants } from "../../../styles/src/components/chat-attachment/index.ts";
export type { ChatAttachmentVariants } from "../../../styles/src/components/chat-attachment/index.ts";
export * from "./attachment.tsx";
export type { ChatAttachmentRootProps as ChatAttachmentProps } from "./attachment.tsx";
export { formatChatAttachmentSize, inferChatAttachmentFileKind } from "./file-kind.ts";
export type { ChatAttachmentFileKind, ChatAttachmentMediaType } from "./file-kind.ts";
export * from "./group.tsx";
export * from "./input.tsx";
export type { ChatAttachmentInputRootProps as ChatAttachmentInputProps } from "./input.tsx";
export * from "./parts.tsx";
