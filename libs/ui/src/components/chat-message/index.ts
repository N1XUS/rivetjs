// Rivet addition (no HeroUI v3.2.6 counterpart): assistant / user message layouts; feature set inspired by commercial UI kits'
// public ChatMessage docs, independent implementation (see `chat-message.tsx`).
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
import type { ChatMessageAvatarProps, ChatMessagePartProps, ChatMessageQuoteProps, ChatMessageRootProps } from "./chat-message.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component (namespace: two roots)
 * -----------------------------------------------------------------------------------------------*/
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

export type ChatMessage = {
  RootProps: ChatMessageRootProps;
  AvatarProps: ChatMessageAvatarProps;
  PartProps: ChatMessagePartProps;
  QuoteProps: ChatMessageQuoteProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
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
export type { ChatMessageRootProps, ChatMessageAvatarProps, ChatMessagePartProps, ChatMessageQuoteProps } from "./chat-message.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { chatMessageVariants } from "../../../styles/src/components/chat-message/index.ts";

export type { ChatMessageVariants } from "../../../styles/src/components/chat-message/index.ts";
