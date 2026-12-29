import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CornerDownRight, GripVertical } from "lucide";

import { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { plainPart } from "./part.tsx";

const SLOTS = promptInputVariants();

/** Props of the queue: prompts that wait until the run is over. */
export interface PromptInputQueueProps extends PartProps<"div"> {
  /** When the buttons of a prompt are seen. @default "hover" */
  actionsVisibility?: "always" | "hover";
  /** Names the queue for screen readers. @default "Queued prompts" */
  "aria-label"?: string;
}

/** The prompts that wait until the run is over. */
export const PromptInputQueue = (props: PromptInputQueueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "actionsVisibility", "aria-label"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.queue, local.class)}
      role="region"
      aria-label={local["aria-label"] ?? "Queued prompts"}
      data-actions={local.actionsVisibility ?? "hover"}
      data-slot="prompt-input-queue"
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** The list in the queue. `PromptInputQueueReorder.List` is one that can be sorted. */
export const PromptInputQueueList = (props: PartProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.queueList, local.class)}
      role="list"
      data-slot="prompt-input-queue-list"
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** One prompt that waits in the queue. */
export const PromptInputQueueItem = (props: PartProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.queueItem, local.class)}
      role="listitem"
      data-slot="prompt-input-queue-item"
      {...rest}
    >
      {local.children}
    </div>
  );
};

export const PromptInputQueueItemBody = plainPart("queueItemBody", "prompt-input-queue-item-body");
export const PromptInputQueueItemContent = plainPart("queueItemContent", "prompt-input-queue-item-content");
export const PromptInputQueueItemDescription = plainPart(
  "queueItemDescription",
  "prompt-input-queue-item-description",
);
export const PromptInputQueueItemAttachments = plainPart(
  "queueItemAttachments",
  "prompt-input-queue-item-attachments",
);
export const PromptInputQueueItemActions = plainPart("queueItemActions", "prompt-input-queue-item-actions");

/** Props of the dots at the start of a prompt. */
export interface PromptInputQueueItemHandleProps {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The dots that show that a row can be dragged. `PromptInputQueueReorder.Item` drags the whole row. */
export const PromptInputQueueItemHandle = (props: PromptInputQueueItemHandleProps): JSX.Element => (
  <span
    class={composeSlotClassName(SLOTS.queueItemHandle, props.class)}
    aria-hidden="true"
    data-slot="prompt-input-queue-item-handle"
  >
    <Icon icon={GripVertical} size={14} />
  </span>
);

/** Props of the picture beside a prompt. */
export interface PromptInputQueueItemIconProps {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** A picture of your own. @default an arrow that turns */
  children?: Content;
}

/** The picture beside a prompt in the queue. */
export const PromptInputQueueItemIcon = (props: PromptInputQueueItemIconProps): JSX.Element => (
  <span
    class={composeSlotClassName(SLOTS.queueItemIcon, props.class)}
    aria-hidden="true"
    data-slot="prompt-input-queue-item-icon"
  >
    {props.children ?? <Icon icon={CornerDownRight} size={14} />}
  </span>
);

/** Props of the text that counts the files without a picture. */
export interface PromptInputQueueItemAttachmentsOverflowProps {
  /** Attachments hidden beyond the visible previews. */
  hiddenCount: number;
  /** What the hidden attachments are called. @default "files" */
  noun?: string;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** "+3 files", for the files that have no picture in the row. Nothing when all of them have one. */
export const PromptInputQueueItemAttachmentsOverflow = (
  props: PromptInputQueueItemAttachmentsOverflowProps,
): JSX.Element | null => {
  const [local] = splitLive(props, ["hiddenCount", "noun", "class"]);
  if (!(local.hiddenCount > 0)) return null;
  return (
    <span
      class={composeSlotClassName(SLOTS.queueItemAttachmentsOverflow, local.class)}
      data-slot="prompt-input-queue-item-attachments-overflow"
    >
      +{local.hiddenCount} {local.noun ?? "files"}
    </span>
  );
};
