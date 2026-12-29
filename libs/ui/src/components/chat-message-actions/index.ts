import { ChatMessageAction, ChatMessageActionsRoot, ChatMessageCopy } from "./chat-message-actions.tsx";
import type {
  ChatMessageActionProps,
  ChatMessageActionsRootProps,
  ChatMessageCopyProps,
} from "./chat-message-actions.tsx";
import { ChatMessageFeedback } from "./chat-message-feedback.tsx";
import type { ChatMessageFeedbackProps } from "./chat-message-feedback.tsx";

/** The row of small buttons under a message: copy it, say if it helped, or an action of your own. */
export const ChatMessageActions = Object.assign(ChatMessageActionsRoot, {
  Root: ChatMessageActionsRoot,
  Action: ChatMessageAction,
  Copy: ChatMessageCopy,
  Feedback: ChatMessageFeedback,
});

/** The props of all parts by name, such as `ChatMessageActions["CopyProps"]`. */
export type ChatMessageActions = {
  Props: ChatMessageActionsRootProps;
  RootProps: ChatMessageActionsRootProps;
  ActionProps: ChatMessageActionProps;
  CopyProps: ChatMessageCopyProps;
  FeedbackProps: ChatMessageFeedbackProps;
};

export { ChatMessageActionsRoot, ChatMessageAction, ChatMessageCopy } from "./chat-message-actions.tsx";
export type {
  ChatMessageActionsRootProps,
  ChatMessageActionsRootProps as ChatMessageActionsProps,
  ChatMessageActionProps,
  ChatMessageCopyProps,
} from "./chat-message-actions.tsx";
export { ChatMessageFeedback } from "./chat-message-feedback.tsx";
export type {
  ChatMessageFeedbackProps,
  ChatMessageFeedbackLabels,
  ChatMessageFeedbackValue,
} from "./chat-message-feedback.tsx";

export { chatMessageActionsVariants } from "../../../styles/src/components/chat-message-actions/index.ts";

export type { ChatMessageActionsVariants } from "../../../styles/src/components/chat-message-actions/index.ts";
