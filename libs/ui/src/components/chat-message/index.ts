import {
  ChatMessageActionsRow,
  ChatMessageAssistant,
  ChatMessageAvatar,
  ChatMessageBody,
  ChatMessageBubble,
  ChatMessageContent,
  ChatMessageMeta,
  ChatMessageQuote,
  ChatMessageUser,
} from "./chat-message.tsx";
import type {
  ChatMessageAvatarProps,
  ChatMessagePartProps,
  ChatMessageQuoteProps,
  ChatMessageRootProps,
} from "./chat-message.tsx";

/** The layouts of one message in a chat: an answer over the full width, or the bubble of a person. */
export const ChatMessage = {
  Assistant: ChatMessageAssistant,
  User: ChatMessageUser,
  Avatar: ChatMessageAvatar,
  Body: ChatMessageBody,
  Bubble: ChatMessageBubble,
  Quote: ChatMessageQuote,
  Content: ChatMessageContent,
  Actions: ChatMessageActionsRow,
  Meta: ChatMessageMeta,
};

/** The props of the parts by name, such as `ChatMessage["AvatarProps"]`. */
export type ChatMessage = {
  RootProps: ChatMessageRootProps;
  AvatarProps: ChatMessageAvatarProps;
  PartProps: ChatMessagePartProps;
  QuoteProps: ChatMessageQuoteProps;
};

export {
  ChatMessageAssistant,
  ChatMessageUser,
  ChatMessageAvatar,
  ChatMessageBody,
  ChatMessageBubble,
  ChatMessageQuote,
  ChatMessageContent,
  ChatMessageActionsRow,
  ChatMessageMeta,
} from "./chat-message.tsx";
export type {
  ChatMessageRootProps,
  ChatMessageAvatarProps,
  ChatMessagePartProps,
  ChatMessageQuoteProps,
} from "./chat-message.tsx";

export { chatMessageVariants } from "../../../styles/src/components/chat-message/index.ts";

export type { ChatMessageVariants } from "../../../styles/src/components/chat-message/index.ts";
