// The message you send flies from the composer to its place in the conversation. The behaviour is `@rivetjs/cdk/chat/message-flight`;
// this adds what a message is made of here: `ChatMessage.User`, its `Bubble`, and `Content` where the bubble holds more than text.
// - Give it to a composer: `<PromptInput flight={flyMessage}>`. A composer without it ships none of this.
// - `makeRoom(element)`, right before you add an answer: the conversation glides up and the answer pops in.
// - Call it in the `onPress` of a suggestion, before you send: `flyMessage(event.target)`.
import { flyMessage as fly, makeRoom as room } from "@rivetjs/cdk/chat/message-flight";
import type { MessageFlightOptions } from "@rivetjs/cdk/chat/message-flight";

const PARTS: MessageFlightOptions = {
  message: "[data-slot=chat-message][data-role=user]",
  bubble: "[data-slot=chat-message-bubble]",
  text: "[data-slot=chat-message-content]",
};

/** Lets the next `ChatMessage.User` fly from `from` to its place. Returns a function that calls it off. */
const flyMessage = (from: Element | EventTarget | null | undefined, options?: MessageFlightOptions): (() => void) =>
  fly(from as Element | null | undefined, options ? { ...PARTS, ...options } : PARTS);

/**
 * The next change of the conversation moves it instead of jumping: older messages glide up, a new one pops in. Call it right before you
 * add a message of somebody else, with the `ChatConversation` or anything next to it. Whoever has scrolled up is left where they read.
 */
const makeRoom = (from: Element | EventTarget | null | undefined, options?: MessageFlightOptions): (() => void) =>
  room(from as Element | null | undefined, options ? { ...PARTS, ...options } : PARTS);

export { flyMessage, makeRoom };
export type { MessageFlightOptions };
