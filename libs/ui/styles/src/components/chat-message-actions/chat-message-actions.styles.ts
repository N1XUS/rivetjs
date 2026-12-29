// Slots of `ChatMessageActions`.
import "../../../out/button.css";
import "../../../out/chat-message-actions.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const chatMessageActionsVariants = tv({
  slots: {
    action: "chat-message-actions__action",
    base: "chat-message-actions",
    copiedIcon: "chat-message-actions__copied-icon",
    copyIcon: "chat-message-actions__copy-icon",
    feedback: "chat-message-actions__feedback",
  },
});

export type ChatMessageActionsVariants = VariantProps<typeof chatMessageActionsVariants>;
