import { conversationViewportOf, scrollToBottom, syncAtBottom } from "@rivetjs/cdk/chat";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowDown } from "lucide";

import { chatConversationVariants } from "../../../styles/src/components/chat-conversation/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";

const SLOTS = chatConversationVariants();

/** Props of a part that is a `div`: its attributes, a class and what stands in it. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** Props of the box that scrolls the messages. */
interface ChatConversationRootProps extends DivProps {
  /** Names the conversation for screen readers. @default "Conversation" */
  "aria-label"?: string;
  /**
   * Whether an answer is being written, so screen readers wait for the whole message: a value or an
   * accessor.
   *
   * @default false
   */
  isStreaming?: boolean | (() => boolean);
  /**
   * Set it when there is a `ChatConversation.ScrollButton`: the root then watches the scrolling to show and
   * hide the button. Without it the conversation needs no script.
   *
   * @default false
   */
  scrollButton?: boolean;
}

/**
 * The messages of a chat in a box that scrolls. It starts at the newest one and stays there while answers
 * grow.
 */
const ChatConversationRoot = (props: ChatConversationRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "aria-label", "isStreaming", "scrollButton"]);
  /** Whether an answer is being written, in the words of `aria-busy`. */
  const busy = (): "true" | undefined => {
    const value = local.isStreaming;
    return (typeof value === "function" ? value() : value) === true ? "true" : undefined;
  };
  return (
    <div
      class={composeSlotClassName(SLOTS.base, local.class)}
      role="log"
      aria-label={local["aria-label"] ?? "Conversation"}
      aria-busy={busy}
      tabIndex={0}
      data-chat-viewport=""
      data-at-bottom="true"
      data-slot="chat-conversation"
      onScroll={
        local.scrollButton ? (event: Event) => syncAtBottom(event.currentTarget as Element) : undefined
      }
      {...rest}
    >
      <div class={SLOTS.stack()}>{local.children}</div>
    </div>
  );
};

/** Props of the column with the messages. */
interface ChatConversationContentProps extends DivProps {
  /**
   * Lets messages of one side that follow each other stand together: a small gap, joined corners, one
   * picture and one `Meta` line at the last one. The messages have to be direct children. What stands
   * between two messages ends a group, and so does `isGroupStart`.
   *
   * @default false
   */
  isGrouped?: boolean;
}

const GROUPED = chatConversationVariants({ isGrouped: true });

/** The column with the messages, in the middle and no wider than reads well. */
const ChatConversationContent = (props: ChatConversationContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "isGrouped"]);
  return (
    <div
      class={composeSlotClassName((local.isGrouped ? GROUPED : SLOTS).content, local.class)}
      data-slot="chat-conversation-content"
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** A time or a day between two messages, which also ends a group. */
const ChatConversationTime = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div class={composeSlotClassName(SLOTS.time, local.class)} data-slot="chat-conversation-time" {...rest}>
      {local.children}
    </div>
  );
};

/** A mark without height at the end of the messages, for your own `scrollIntoView`. */
const ChatConversationScrollAnchor = (props: Omit<DivProps, "children">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.scrollAnchor, local.class)}
      aria-hidden="true"
      data-slot="chat-conversation-scroll-anchor"
      {...rest}
    />
  );
};

/** Props of the button that goes back to the newest message, those of `Button`. */
interface ChatConversationScrollButtonProps extends Omit<ButtonRootProps, "onPress"> {
  /** Names the button for screen readers. @default "Scroll to bottom" */
  "aria-label"?: string;
  /** Whether the messages glide to the end or jump there. @default "smooth" */
  behavior?: ScrollBehavior;
}

/**
 * The button that goes back to the newest message. It shows only away from it, and needs `scrollButton` on
 * the root.
 */
const ChatConversationScrollButton = (props: ChatConversationScrollButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "aria-label",
    "behavior",
    "variant",
    "size",
    "isIconOnly",
  ]);
  const behavior = local.behavior ?? "smooth";
  return (
    <div class={SLOTS.scrollButtonContainer()} data-slot="chat-conversation-scroll-button-container">
      <ButtonRoot
        variant={local.variant ?? "secondary"}
        size={local.size ?? "sm"}
        isIconOnly={local.isIconOnly ?? true}
        class={composeTwRenderProps(local.class as never, SLOTS.scrollButton())}
        aria-label={local["aria-label"] ?? "Scroll to bottom"}
        data-slot="chat-conversation-scroll-button"
        onPress={(event) => {
          const viewport = conversationViewportOf(event.target as Element | null);
          if (viewport) scrollToBottom(viewport, behavior);
        }}
        {...rest}
      >
        {local.children ?? <Icon icon={ArrowDown} size={16} aria-hidden="true" />}
      </ButtonRoot>
    </div>
  );
};

export {
  ChatConversationRoot,
  ChatConversationContent,
  ChatConversationTime,
  ChatConversationScrollAnchor,
  ChatConversationScrollButton,
};
export type {
  ChatConversationRootProps,
  ChatConversationContentProps,
  DivProps as ChatConversationTimeProps,
  ChatConversationScrollButtonProps,
};
