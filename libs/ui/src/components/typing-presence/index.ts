import { TypingPresenceRoot } from "./typing-presence.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const TypingPresence = Object.assign(TypingPresenceRoot, {
  Root: TypingPresenceRoot,
});

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { TypingPresenceRoot } from "./typing-presence.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { typingPresenceVariants } from "../../../styles/src/components/typing-presence/index.ts";

export type { TypingPresenceVariants } from "../../../styles/src/components/typing-presence/index.ts";
