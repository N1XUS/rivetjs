import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import {
  File as FileIcon,
  FileArchive,
  FileCode,
  FileImage,
  FileMusic,
  FileSpreadsheet,
  FileText,
  FileVideoCamera,
} from "lucide";

import { chatAttachmentVariants } from "../../../styles/src/components/chat-attachment/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { CloseButtonRoot } from "../close-button/close-button.tsx";
import type { CloseButtonRootProps } from "../close-button/close-button.tsx";
import { ChatAttachmentContext } from "./context.ts";
import { formatChatAttachmentSize } from "./file-kind.ts";
import type { ChatAttachmentFileKind } from "./file-kind.ts";

const SLOTS = chatAttachmentVariants();

/** Props of the small parts of a file. */
export interface ChatAttachmentPartProps {
  /** What stands in the part, in place of ours. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Shows a picture or a film, and an icon for every other file. */
export const ChatAttachmentPreview = (props: ChatAttachmentPartProps): JSX.Element => {
  const [local] = splitLive(props, ["children", "class"]);
  const context = useContext(ChatAttachmentContext);
  const cls = composeSlotClassName(SLOTS.preview, local.class);
  /** What the file looks like, as far as we can show it. */
  const media = () => {
    if (context.src && context.mediaType === "image")
      return (
        <img
          class={SLOTS.previewImage()}
          src={context.src}
          alt={context.name ?? ""}
          loading="lazy"
          decoding="async"
        />
      );
    if (context.src && context.mediaType === "video")
      return (
        <video
          class={SLOTS.previewVideo()}
          src={context.src}
          muted
          playsInline
          preload="metadata"
          aria-label={context.name}
        />
      );
    return <ChatAttachmentIcon />;
  };
  return (
    <div class={cls} data-slot="chat-attachment-preview">
      {local.children ?? media()}
    </div>
  );
};

const KIND_ICONS: Record<ChatAttachmentFileKind, IconNode> = {
  pdf: FileText,
  archive: FileArchive,
  spreadsheet: FileSpreadsheet,
  document: FileText,
  code: FileCode,
  audio: FileMusic,
  video: FileVideoCamera,
  image: FileImage,
  generic: FileIcon,
};

/** The icon for the kind of the file. */
export const ChatAttachmentIcon = (props: ChatAttachmentPartProps): JSX.Element => {
  const [local] = splitLive(props, ["children", "class"]);
  const context = useContext(ChatAttachmentContext);
  const kind = context.kind ?? "generic";
  return (
    <span
      class={composeSlotClassName(SLOTS.icon, local.class)}
      data-kind={kind}
      aria-hidden="true"
      data-slot="chat-attachment-icon"
    >
      {local.children ?? <Icon icon={KIND_ICONS[kind]} size={16} />}
    </span>
  );
};

/** Holds the name, and in a card the size below it. */
export const ChatAttachmentInfo = (props: ChatAttachmentPartProps): JSX.Element => {
  const [local] = splitLive(props, ["children", "class"]);
  const context = useContext(ChatAttachmentContext);
  return (
    <div class={composeSlotClassName(SLOTS.info, local.class)} data-slot="chat-attachment-info">
      {local.children ?? (
        <>
          <ChatAttachmentName />
          {context.layout === "card" ? <ChatAttachmentSize /> : null}
        </>
      )}
    </div>
  );
};

/** The name of the file with its ending. */
export const ChatAttachmentName = (props: ChatAttachmentPartProps): JSX.Element => {
  const [local] = splitLive(props, ["children", "class"]);
  const context = useContext(ChatAttachmentContext);
  return (
    <span class={composeSlotClassName(SLOTS.name, local.class)} data-slot="chat-attachment-name">
      {local.children ?? context.name}
    </span>
  );
};

/** The size of the file for people. Draws nothing when nobody knows it. */
export const ChatAttachmentSize = (props: ChatAttachmentPartProps): JSX.Element | null => {
  const [local] = splitLive(props, ["children", "class"]);
  const context = useContext(ChatAttachmentContext);
  const text = local.children ?? formatChatAttachmentSize(context.size);
  if (text === "" || text == null) return null;
  return (
    <span class={composeSlotClassName(SLOTS.size, local.class)} data-slot="chat-attachment-size">
      {text}
    </span>
  );
};

/** Props of the button that takes a file away: those of our CloseButton. */
export type ChatAttachmentRemoveProps = CloseButtonRootProps;

/** Takes the file away. Drawn by the root when it gets `onRemove`. */
export const ChatAttachmentRemove = (props: ChatAttachmentRemoveProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <CloseButtonRoot
      class={composeTwRenderProps(local.class as never, SLOTS.remove())}
      aria-label="Remove attachment"
      data-slot="chat-attachment-remove"
      {...rest}
    />
  );
};
