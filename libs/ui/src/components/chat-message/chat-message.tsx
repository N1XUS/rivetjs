import { Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { chatMessageVariants } from "../../../styles/src/components/chat-message/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { avatarVariants } from "../../../styles/src/components/avatar/index.ts";
import { AvatarFallback, AvatarImage, AvatarRoot } from "../avatar/avatar.tsx";
import type { AvatarRootProps } from "../avatar/avatar.tsx";

const SLOTS = chatMessageVariants();

/** Props of a part that is a `div`: its attributes, a class and what stands in it. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** Props of one message as a whole, from the assistant or from a person. */
interface ChatMessageRootProps extends DivProps {
  /**
   * When the row of `ChatMessage.Actions` shows: always, or while the pointer or the focus is in the
   * message.
   *
   * @default "always" for Assistant, "hover" for User
   */
  actionsVisibility?: "always" | "hover";
  /**
   * Whether the answer is being written: its actions stay hidden and fade in when it ends. A value or an
   * accessor, only for `Assistant`.
   *
   * @default false
   */
  isStreaming?: boolean | (() => boolean);
  /**
   * Begins a new group in a conversation with `isGrouped`, although a message of the same side stands before
   * it: for another person, or after a pause.
   *
   * @default false
   */
  isGroupStart?: boolean;
}

/** A message of the assistant over the full width: a picture at the side, then the answer. */
const ChatMessageAssistant = (props: ChatMessageRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "actionsVisibility",
    "isGroupStart",
    "isStreaming",
  ]);
  /** Whether the answer is being written, in the words of `data-streaming`. */
  const streaming = (): "true" | undefined => {
    const value = local.isStreaming;
    return (typeof value === "function" ? value() : value) ? "true" : undefined;
  };
  return (
    <div
      class={`${SLOTS.base()} ${composeSlotClassName(SLOTS.assistant, local.class)}`}
      data-slot="chat-message"
      data-role="assistant"
      data-actions={local.actionsVisibility ?? "always"}
      data-group-start={local.isGroupStart ? "" : undefined}
      data-streaming={streaming()}
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** A message of a person, as a bubble at the end of the line. */
const ChatMessageUser = (props: ChatMessageRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "actionsVisibility",
    "isGroupStart",
    "isStreaming",
  ]);
  return (
    <div
      class={`${SLOTS.base()} ${composeSlotClassName(SLOTS.user, local.class)}`}
      data-slot="chat-message"
      data-role="user"
      data-actions={local.actionsVisibility ?? "hover"}
      data-group-start={local.isGroupStart ? "" : undefined}
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** Props of the picture beside a message, those of `Avatar`. */
interface ChatMessageAvatarProps extends Omit<AvatarRootProps, "children"> {
  /** The address of the picture. Without one, and until it is loaded, `fallback` shows. */
  src?: string;
  /** What the picture shows, for screen readers. @default "" */
  alt?: string;
  /** What stands in place of a picture: initials or an `Icon`. */
  fallback?: Content;
  /**
   * `false` keeps the place of the picture empty, for messages of one sender that follow each other.
   *
   * @default true
   */
  show?: boolean;
  /** Your own parts of `Avatar` in place of picture and fallback. */
  children?: Content;
}

/** The small picture beside a message: a photo, initials or an icon. */
const ChatMessageAvatar = (props: ChatMessageAvatarProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "src",
    "alt",
    "fallback",
    "show",
    "size",
    "color",
    "variant",
  ]);
  const cls = composeSlotClassName(SLOTS.avatar, local.class);
  if (local.show === false)
    return <div class={cls} data-slot="chat-message-avatar" data-hidden="true" aria-hidden="true" />;
  const src = local.src;
  const size = local.size ?? "sm";
  const color = local.color ?? "accent";
  const variant = local.variant ?? "soft";
  // The ui Avatar has effects that would start a resumed page at load, so without `src` it is only markup.
  if (!src && local.children == null) {
    const slots = avatarVariants({ size, color, variant });
    return (
      <div class={cls} data-slot="chat-message-avatar">
        <span class={slots.base()} data-slot="avatar" {...(rest as {})}>
          <span class={slots.fallback()} data-slot="avatar-fallback">
            {local.fallback}
          </span>
        </span>
      </div>
    );
  }
  return (
    <div class={cls} data-slot="chat-message-avatar">
      <AvatarRoot size={size} color={color} variant={variant} {...rest}>
        {local.children ?? [
          src ? <AvatarImage src={src} alt={local.alt ?? ""} /> : null,
          <AvatarFallback>{local.fallback}</AvatarFallback>,
        ]}
      </AvatarRoot>
    </div>
  );
};

/** Makes a part that is only a `div` with a class of ours. */
const part =
  (slot: "body" | "bubble" | "content" | "actions", dataSlot: string) =>
  (props: DivProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <div class={composeSlotClassName(SLOTS[slot], local.class)} data-slot={dataSlot} {...rest}>
        {local.children}
      </div>
    );
  };

/** The column beside the picture: the text, tools, sources and actions of an answer. */
const ChatMessageBody = part("body", "chat-message-body");
/** The bubble around the message of a person. */
const ChatMessageBubble = part("bubble", "chat-message-bubble");
/** The text of the message. `ChatMessageActions.Copy` selects it when the browser refuses the clipboard. */
const ChatMessageContent = part("content", "chat-message-content");
/** Props of the message that is answered, shown above the answer. */
interface ChatMessageQuoteProps extends Omit<JSX.IntrinsicElements["blockquote"], "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Who wrote the message, in a line above it. Without it there is no such line. */
  author?: Content;
  /** The words of the message, of which one line is shown. */
  children?: Content;
}

/**
 * The message a reply belongs to, above `Content` in a `Bubble`. With `flyMessage` its lines come out of
 * `SwipeReply.Quote`.
 */
const ChatMessageQuote = (props: ChatMessageQuoteProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["author", "children", "class"]);
  return (
    <blockquote
      class={composeSlotClassName(SLOTS.quote, local.class)}
      data-slot="chat-message-quote"
      {...rest}
    >
      <Show when={local.author != null}>
        <p class={SLOTS.quoteAuthor()} data-slot="chat-message-quote-author" data-flight-line="author">
          {local.author}
        </p>
      </Show>
      <p class={SLOTS.quoteText()} data-slot="chat-message-quote-text" data-flight-line="text">
        {local.children}
      </p>
    </blockquote>
  );
};
/** The row for buttons under the message, usually `ChatMessageActions`. */
const ChatMessageActionsRow = part("actions", "chat-message-actions-row");
/**
 * A small quiet line for a time, a model or a status. In a grouped conversation only the last message of a
 * group shows it.
 */
const ChatMessageMeta = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.meta, local.class)}
      data-slot="chat-message-meta"
      data-message-line=""
      {...rest}
    >
      {local.children}
    </div>
  );
};

export {
  ChatMessageAssistant,
  ChatMessageUser,
  ChatMessageAvatar,
  ChatMessageBody,
  ChatMessageBubble,
  ChatMessageContent,
  ChatMessageQuote,
  ChatMessageActionsRow,
  ChatMessageMeta,
};
export type {
  ChatMessageRootProps,
  ChatMessageAvatarProps,
  ChatMessageQuoteProps,
  DivProps as ChatMessagePartProps,
};
