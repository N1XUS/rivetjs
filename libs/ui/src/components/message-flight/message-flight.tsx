import { flyMessage as fly, makeRoom as room } from "@rivetjs/cdk/chat/message-flight";
import type { MessageFlightOptions } from "@rivetjs/cdk/chat/message-flight";

/** How a message of `ChatMessage` is found in the page: the message of the user, its bubble and its text. */
const PARTS: MessageFlightOptions = {
  message: "[data-slot=chat-message][data-role=user]",
  bubble: "[data-slot=chat-message-bubble]",
  text: "[data-slot=chat-message-content]",
};

/**
 * Lets the next `ChatMessage.User` fly from an element, such as the composer, to its place. Give it to
 * `PromptInput` as `flight`, or call it in the `onPress` of a suggestion, before you send. Returns a function
 * that calls it off.
 */
const flyMessage = (
  from: Element | EventTarget | null | undefined,
  options?: MessageFlightOptions,
): (() => void) => fly(from as Element | null | undefined, options ? { ...PARTS, ...options } : PARTS);

/**
 * Lets the next change of the conversation glide instead of jump: older messages move up, a new one pops in.
 * Call it right before you add a message of somebody else, with the `ChatConversation` or anything next to
 * it. Whoever has scrolled up is left where they read. Returns a function that calls it off.
 */
const makeRoom = (
  from: Element | EventTarget | null | undefined,
  options?: MessageFlightOptions,
): (() => void) => room(from as Element | null | undefined, options ? { ...PARTS, ...options } : PARTS);

export { flyMessage, makeRoom };
export type { MessageFlightOptions };
