// TypingPresence: a message bubble that starts as three dots and becomes the message.
// Spec: docs/design/specs/2026-12-24-small-components-design.md.
// - Behaviour is `attachTypingPresence` of `@rivetjs/cdk/typing-presence`; this file is markup and labels.
// - The controller changes `data-typing` first and the signal follows: it has to see the small bubble before the large one is laid
//   out.
// - Works in any row. In a `ChatMessage` the whole message comes and goes, and its avatar moves along.
import { attachTypingPresence } from "@rivetjs/cdk/typing-presence";
import type { TypingPresenceController } from "@rivetjs/cdk/typing-presence";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { typingPresenceVariants } from "../../../styles/src/components/typing-presence/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = typingPresenceVariants();

interface TypingPresenceRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** The message. Empty while the person types. */
  children?: Content;
  class?: string;
  /** The dots show. When it turns `false`, they become the message; without one the row leaves. */
  isTyping?: boolean;
  /** Who types: a screen reader hears "Mia is typing". */
  name?: string;
  /** What a screen reader hears. @default `${name} is typing` */
  label?: string;
  /** The person stopped without a message, and the row has left: take it out of your list. */
  onLeft?: () => void;
}

const TypingPresenceRoot = (props: TypingPresenceRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isTyping", "label", "name", "onLeft"]);
  const root = createRef<HTMLDivElement>();
  // What the document shows. A signal, because the page brings its value along: when the first press changes `isTyping`, this
  // component starts with the changed prop, and only the signal still knows that the server drew dots. A row that was made in the
  // browser comes in, one from the server is there.
  // (A signal whose first value is computed by a function inside the call does not travel, so it is computed before.)
  const first = !untrack(() => local.isTyping) ? "message" : typeof document === "undefined" ? "dots" : "new";
  const shown = signal<"new" | "dots" | "message">(first);
  let presence: TypingPresenceController | undefined;
  clientEffect(
    () => {
      const isTyping = local.isTyping ?? false;
      const element = root();
      if (!element) return;
      const message = (): HTMLElement | null => element.closest<HTMLElement>("[data-slot='chat-message']");
      // After the text is in the document.
      queueMicrotask(() => {
        if (!element.isConnected) return;
        presence ??= attachTypingPresence(element, {
          row: message,
          avatar: () => message()?.querySelector<HTMLElement>("[data-slot='chat-message-avatar']") ?? null,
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
      ref={root}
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

export { TypingPresenceRoot };
export type { TypingPresenceRootProps };
