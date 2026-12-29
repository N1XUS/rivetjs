import { selectedFiles } from "@rivetjs/cdk/chat";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Paperclip } from "lucide";

import { chatAttachmentVariants } from "../../../styles/src/components/chat-attachment/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { markDropTarget, takeDroppedFiles, unmarkDropTarget } from "./drop-target.ts";

const SLOTS = chatAttachmentVariants();

/** Props of what lets people pick and drop files. */
export interface ChatAttachmentInputRootProps {
  /** Native `accept` filter (also applied to dropped files). */
  accept?: string;
  /** Whether more than one file can be taken at once. @default true */
  multiple?: boolean;
  /** Disables the picker and dropping (live: a reactive value is followed). */
  isDisabled?: boolean;
  /** Called with the picked / dropped files (after the `accept` filter). */
  onFilesSelected?: (files: File[]) => void;
  /** The field with `Trigger` and `Dropzone` somewhere in it. */
  children?: Content;
}

/** Holds the hidden file input and listens for files dropped on a `Dropzone` inside. */
export const ChatAttachmentInputRoot = (props: ChatAttachmentInputRootProps): JSX.Element => {
  const [local] = splitLive(props, ["accept", "multiple", "isDisabled", "onFilesSelected", "children"]);
  // Read on use: live props (e.g. `isDisabled={uploading()}`) are followed, not frozen at the first render.
  /** Whether several files can be taken, unless the app says no. */
  const multiple = (): boolean => local.multiple !== false;
  /** Whether no files are taken right now. */
  const isDisabled = (): boolean => local.isDisabled === true;
  /** Tells the app about files, if there are any. */
  const pass = (files: File[]): void => {
    if (files.length) local.onFilesSelected?.(files);
  };
  /** Passes the files that were dropped on a `Dropzone`. */
  const drop = (event: DragEvent): void =>
    pass(takeDroppedFiles(event, { accept: local.accept, multiple: multiple(), isDisabled: isDisabled() }));
  /** Passes the picked files and empties the input, so that the same file can be picked again. */
  const pick = (event: Event): void => {
    const input = event.currentTarget as HTMLInputElement;
    const files = selectedFiles(input.files, local.accept, multiple());
    input.value = "";
    pass(files);
  };
  return (
    <div
      class={SLOTS.input()}
      data-chat-attachment-input=""
      data-disabled={isDisabled() ? "true" : undefined}
      onDragOver={(event: DragEvent) => markDropTarget(event, isDisabled())}
      onDragLeave={(event: DragEvent) => unmarkDropTarget(event)}
      onDrop={(event: DragEvent) => drop(event)}
    >
      <input
        class={SLOTS.fileInput()}
        type="file"
        accept={local.accept}
        multiple={multiple()}
        disabled={isDisabled()}
        tabIndex={-1}
        aria-hidden="true"
        hidden
        onChange={(event: Event) => pick(event)}
      />
      {local.children}
    </div>
  );
};

/** Opens the file picker of the `ChatAttachmentInput` around a button. */
const openPicker = (button: EventTarget | null): void => {
  const root = (button as Element | null)?.closest?.("[data-chat-attachment-input]");
  const input = root?.querySelector<HTMLInputElement>(":scope > input[type=file]");
  if (input && !input.disabled) input.click();
};

/** Props of the button that opens the file picker. */
export interface ChatAttachmentInputTriggerProps extends Omit<ButtonRootProps, "onPress"> {
  /** Names the button for screen readers. @default "Attach files" */
  "aria-label"?: string;
}

/** Opens the file picker. A paperclip, unless you give it something else. */
export const ChatAttachmentInputTrigger = (props: ChatAttachmentInputTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "aria-label",
    "variant",
    "size",
    "isIconOnly",
  ]);
  return (
    <ButtonRoot
      variant={local.variant ?? "ghost"}
      size={local.size ?? "sm"}
      isIconOnly={local.isIconOnly ?? local.children == null}
      class={composeTwRenderProps(local.class as never, SLOTS.trigger())}
      aria-label={local["aria-label"] ?? "Attach files"}
      data-slot="chat-attachment-input-trigger"
      onPress={(event) => openPicker(event.target)}
      {...rest}
    >
      {local.children ?? <Icon icon={Paperclip} size={16} aria-hidden="true" />}
    </ButtonRoot>
  );
};

/** The attributes that make an element of yours a place for files. */
export interface ChatAttachmentDropzoneRenderProps {
  /** Says that files can be dropped here. */
  "data-chat-dropzone": "";
  /** Name of the part, for styles and tests. */
  "data-slot": "chat-attachment-dropzone";
}

/** Props of the place that files are dropped on. */
export interface ChatAttachmentInputDropzoneProps {
  /** Render the drop target yourself (`(props) => <PromptInput.Shell {...props}>…</PromptInput.Shell>`). */
  render?: (props: ChatAttachmentDropzoneRenderProps) => JSX.Element;
  /** What stands in the place, such as the field. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The place that files are dropped on. Carries `data-drop-target` while they are over it. */
export const ChatAttachmentInputDropzone = (props: ChatAttachmentInputDropzoneProps): JSX.Element => {
  const [local] = splitLive(props, ["render", "children", "class"]);
  const attributes: ChatAttachmentDropzoneRenderProps = {
    "data-chat-dropzone": "",
    "data-slot": "chat-attachment-dropzone",
  };
  if (local.render) return local.render(attributes);
  return (
    <div class={composeSlotClassName(SLOTS.dropzone, local.class)} {...attributes}>
      {local.children}
    </div>
  );
};
