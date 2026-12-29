import { TypingPresenceRoot } from "./typing-presence.tsx";
import type { TypingPresenceRootProps } from "./typing-presence.tsx";

/** A message bubble that is three dots first and the message later. */
export const TypingPresence = Object.assign(TypingPresenceRoot, {
  Root: TypingPresenceRoot,
});

/** The props by name, such as `TypingPresence["RootProps"]`. */
export type TypingPresence = {
  Props: TypingPresenceRootProps;
  RootProps: TypingPresenceRootProps;
};

export { TypingPresenceRoot };
export type {
  TypingPresenceRootProps,
  TypingPresenceRootProps as TypingPresenceProps,
} from "./typing-presence.tsx";

export { typingPresenceVariants } from "../../../styles/src/components/typing-presence/index.ts";

export type { TypingPresenceVariants } from "../../../styles/src/components/typing-presence/index.ts";
