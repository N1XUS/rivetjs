import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, Copy } from "lucide";

import { chatMessageActionsVariants } from "../../../styles/src/components/chat-message-actions/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { copyWithFeedback } from "../../utils/copy-feedback.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";

const SLOTS = chatMessageActionsVariants();

/** Props of the row of buttons under a message. */
interface ChatMessageActionsRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** Names the group of buttons for screen readers. @default "Message actions" */
  "aria-label"?: string;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The buttons in your order: `Copy`, `Feedback`, and an `Action` for anything else. */
  children?: Content;
}

/** The row of small buttons under a message: copy it, say if it helped, or an action of your own. */
const ChatMessageActionsRoot = (props: ChatMessageActionsRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "aria-label"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.base, local.class)}
      role="group"
      aria-label={local["aria-label"] ?? "Message actions"}
      data-slot="chat-message-actions"
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** Props of one button in the row, those of `Button`. */
type ChatMessageActionProps = ButtonRootProps;

/** A small ghost button for one icon, for anything the app offers. Give it an `aria-label`. */
const ChatMessageAction = (props: ChatMessageActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "variant", "size", "isIconOnly"]);
  const cls = composeTwRenderProps(local.class as never, SLOTS.action());
  return (
    <ButtonRoot
      variant={local.variant ?? "ghost"}
      size={local.size ?? "sm"}
      isIconOnly={local.isIconOnly ?? true}
      class={cls}
      data-slot="chat-message-action"
      {...rest}
    />
  );
};

/** Props of the button that copies the message. */
interface ChatMessageCopyProps extends Omit<ChatMessageActionProps, "children" | "onPress"> {
  /** Icons of your own in place of ours. The button carries `data-copied` while it shows that it worked. */
  children?: Content;
  /** What goes to the clipboard. A function is read at the press, for a message that is still growing. */
  text: string | (() => string);
  /** Names the button for screen readers. @default "Copy" */
  "aria-label"?: string;
  /** The name of the button while the check shows. @default "Copied" */
  copiedLabel?: string;
  /** Spoken when the browser refuses the copy; the message is selected then, ready for Ctrl+C / Cmd+C. @default "Couldn’t copy, text selected" */
  failedLabel?: string;
  /** Called after the copy with whether the clipboard accepted it. */
  onCopy?: (copied: boolean) => void;
  /** The size of our two icons in px. @default 16 */
  iconSize?: number;
}

/**
 * Finds the text of the message the button belongs to, which is selected when the browser refuses the copy.
 */
const messageOf = (button: Element): Element | null | undefined =>
  button.closest('[data-slot="chat-message"]')?.querySelector('[data-slot="chat-message-content"]');

/**
 * The button that puts the message on the clipboard. Its icon becomes a check for a moment when it worked.
 */
const ChatMessageCopy = (props: ChatMessageCopyProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "text",
    "aria-label",
    "copiedLabel",
    "failedLabel",
    "onCopy",
    "iconSize",
    "children",
  ]);
  const label = local["aria-label"] ?? "Copy";
  const copiedLabel = local.copiedLabel ?? "Copied";
  const failedLabel = local.failedLabel;
  const onCopy = local.onCopy;
  const text = local.text;
  const size = local.iconSize ?? 16;
  return (
    <ChatMessageAction
      aria-label={label}
      data-copy-button=""
      onPress={(event) =>
        copyWithFeedback(
          event.target,
          typeof text === "function" ? text() : text,
          { label, copiedLabel, failedLabel },
          onCopy,
          1400,
          messageOf,
        )
      }
      {...rest}
    >
      {local.children ?? (
        <>
          <Icon icon={Copy} size={size} class={SLOTS.copyIcon()} aria-hidden="true" />
          <Icon icon={Check} size={size} class={SLOTS.copiedIcon()} aria-hidden="true" />
        </>
      )}
    </ChatMessageAction>
  );
};

export { ChatMessageActionsRoot, ChatMessageAction, ChatMessageCopy };
export type { ChatMessageActionsRootProps, ChatMessageActionProps, ChatMessageCopyProps };
