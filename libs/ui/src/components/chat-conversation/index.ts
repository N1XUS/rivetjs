import {
  ChatConversationContent,
  ChatConversationRoot,
  ChatConversationScrollAnchor,
  ChatConversationScrollButton,
  ChatConversationTime,
} from "./chat-conversation.tsx";
import type {
  ChatConversationContentProps,
  ChatConversationRootProps,
  ChatConversationScrollButtonProps,
  ChatConversationTimeProps,
} from "./chat-conversation.tsx";

/**
 * The messages of a chat in a box that scrolls. It starts at the newest one and stays there while answers
 * grow.
 */
export const ChatConversation = Object.assign(ChatConversationRoot, {
  Root: ChatConversationRoot,
  Content: ChatConversationContent,
  Time: ChatConversationTime,
  ScrollAnchor: ChatConversationScrollAnchor,
  ScrollButton: ChatConversationScrollButton,
});

/** The props of all parts by name, such as `ChatConversation["ContentProps"]`. */
export type ChatConversation = {
  Props: ChatConversationRootProps;
  RootProps: ChatConversationRootProps;
  ContentProps: ChatConversationContentProps;
  TimeProps: ChatConversationTimeProps;
  ScrollButtonProps: ChatConversationScrollButtonProps;
};

export {
  ChatConversationRoot,
  ChatConversationContent,
  ChatConversationTime,
  ChatConversationScrollAnchor,
  ChatConversationScrollButton,
} from "./chat-conversation.tsx";
export type {
  ChatConversationRootProps,
  ChatConversationRootProps as ChatConversationProps,
  ChatConversationContentProps,
  ChatConversationTimeProps,
  ChatConversationScrollButtonProps,
} from "./chat-conversation.tsx";

export { chatConversationVariants } from "../../../styles/src/components/chat-conversation/index.ts";

export type { ChatConversationVariants } from "../../../styles/src/components/chat-conversation/index.ts";
