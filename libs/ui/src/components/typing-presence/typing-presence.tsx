import { attachTypingPresence } from "@rivetjs/cdk/typing-presence";
import type { TypingPresenceController } from "@rivetjs/cdk/typing-presence";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { typingPresenceVariants } from "../../../styles/src/components/typing-presence/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = typingPresenceVariants();

/** What the document shows: a row that is new here, the dots, or the message. */
type ShownBubble = "new" | "dots" | "message";

/** Props of the bubble, together with everything a `div` takes. */
interface TypingPresenceRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** The message. Empty while the person types. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The dots show. When it turns `false`, they become the message; without one the row leaves. */
  isTyping?: boolean;
  /** Who types: a screen reader hears "Mia is typing". */
  name?: string;
  /** What a screen reader hears. @default `${name} is typing` */
  label?: string;
  /** What takes the place in the list. @default the `ChatMessage` around it, else the bubble */
  row?: () => HTMLElement | null;
  /**
   * The picture beside the bubble: it comes in with it and slides along when it grows.
   * @default the avatar of the `ChatMessage`
   */
  avatar?: () => HTMLElement | null;
  /** The person stopped without a message, and the row has left: take it out of your list. */
  onLeft?: () => void;
}

/** A message bubble that starts as three dots and becomes the message. It works in any row. */
const TypingPresenceRoot = (props: TypingPresenceRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "avatar",
    "children",
    "class",
    "isTyping",
    "label",
    "name",
    "onLeft",
    "ref",
    "row",
  ]);
  const root = createRef<HTMLDivElement>();
  // A row that is made in the browser comes in, one from the server is there already.
  let first: ShownBubble = "message";
  if (untrack(() => local.isTyping)) first = typeof document === "undefined" ? "dots" : "new";
  // A signal, because it travels with the page: at the first press `isTyping` has changed already, and only the
  // signal still knows that the server drew dots.
  const shown = signal<ShownBubble>(first);
  let presence: TypingPresenceController | undefined;
  clientEffect(
    () => {
      const isTyping = local.isTyping ?? false;
      const element = root();
      if (!element) return;
      // After the text is in the document.
      queueMicrotask(() => {
        if (!element.isConnected) return;
        presence ??= attachTypingPresence(element, {
          row: () => (local.row ? local.row() : messageAround(element)),
          avatar: () => (local.avatar ? local.avatar() : avatarBeside(element)),
          // Only a signal that the markup reads travels with the page.
          onChange: (hasDots) => shown.set(hasDots ? "dots" : "message"),
          onLeft: () => local.onLeft?.(),
        });
        presence.show(isTyping, untrack(shown) === "new");
      });
    },
    { when: "interaction" },
  );
  onCleanup(() => presence?.destroy());
  return (
    <div
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="typing-presence"
      data-typing={shown() === "message" ? undefined : ""}
      data-typing-presence=""
    >
      <div aria-hidden="true" class={SLOTS.skin()} data-slot="typing-presence-skin" data-typing-skin="" />
      <div class={SLOTS.content()} data-slot="typing-presence-content" data-typing-content="">
        {local.children}
      </div>
      <div
        role="status"
        aria-label={local.label ?? (local.name ? `${local.name} is typing` : "Typing")}
        class={SLOTS.dots()}
        data-slot="typing-presence-dots"
        data-typing-dots=""
      >
        <span class={SLOTS.dot()} />
        <span class={SLOTS.dot()} />
        <span class={SLOTS.dot()} />
      </div>
    </div>
  );
};

/** The `ChatMessage` that the bubble stands in, if there is one. */
const messageAround = (bubble: HTMLElement): HTMLElement | null =>
  bubble.closest<HTMLElement>("[data-slot='chat-message']");

/** The picture of the `ChatMessage` around the bubble, if it has one. */
const avatarBeside = (bubble: HTMLElement): HTMLElement | null =>
  messageAround(bubble)?.querySelector<HTMLElement>("[data-slot='chat-message-avatar']") ?? null;

export { TypingPresenceRoot };
export type { TypingPresenceRootProps };
