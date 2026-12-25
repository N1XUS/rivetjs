// SwipeReply: a chat message that is pulled aside to answer it and held for reactions. Spec:
// docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachSwipeReply` and `moveQuote` of `@rivetjs/cdk/swipe-reply`; this file is markup, labels and the reaction.
// - The root is as wide as its message: put it around `ChatMessage.Bubble`, inside `ChatMessage.User` or `ChatMessage.Assistant`.
// - The bar of reactions is rendered while it is open; the page has two buttons per message until then.
// - `Quote` belongs above the composer and is told what to show by the app. The arrow that flies into it comes from the message
//   that was pulled last.
import { createId } from "@rivetjs/cdk/id";
import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { attachSwipeReply, moveQuote } from "@rivetjs/cdk/swipe-reply";
import type { SwipeReplyController } from "@rivetjs/cdk/swipe-reply";
import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, For, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Heart, Laugh, PartyPopper, Reply, SmilePlus, ThumbsUp, X } from "lucide";

import { swipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";

const SLOTS = swipeReplyVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> & { class?: string; children?: Content };

interface SwipeReplyReaction {
  id: string;
  /** Its name for screen readers. */
  label: string;
  /** Lucide icon data. */
  icon: IconNode;
  /** @default "default" */
  color?: "default" | "accent" | "danger" | "warning" | "success" | "violet";
  /** The icon is filled with its colour. */
  isFilled?: boolean;
}

const REACTIONS: readonly SwipeReplyReaction[] = [
  { id: "heart", label: "Heart", icon: Heart, color: "danger", isFilled: true },
  { id: "thumbs-up", label: "Thumbs up", icon: ThumbsUp, color: "accent" },
  { id: "laugh", label: "Laugh", icon: Laugh, color: "warning" },
  { id: "party", label: "Party", icon: PartyPopper, color: "violet" },
];

interface SwipeReplyLabels {
  reply: string;
  /** Name of the button that opens the reactions; gets the name of the reaction on the message. */
  react: (current: string | undefined) => string;
  /** Name of the bar. */
  reactions: string;
}

const LABELS: SwipeReplyLabels = {
  reply: "Reply",
  react: (current) => (current ? `React, now ${current}` : "React"),
  reactions: "Reactions",
};

/* -------------------------------------------------------------------------------------------------
 * SwipeReply Root
 * -----------------------------------------------------------------------------------------------*/
interface SwipeReplyRootProps extends DivProps {
  /** The message. */
  children?: Content;
  /** The message was pulled far enough, or its Reply button pressed. Without it the message cannot be pulled. */
  onReply?: () => void;
  /** Id of the reaction on the message (controlled), `null` for none. */
  reaction?: string | null | Signal<string | null> | (() => string | null);
  defaultReaction?: string | null;
  /** A reaction was picked. `null`: the one that was there was picked again. */
  onReactionChange?: (reaction: string | null) => void;
  /** What the bar offers, up to six. An empty list turns it off. @default heart, thumbs up, laugh, party */
  reactions?: readonly SwipeReplyReaction[];
  /** Your own message, on the far side: the reaction and the buttons go to its other corner. */
  isOwn?: boolean;
  /** Lets a mouse select the text. The mouse then neither pulls nor holds; it has the buttons. */
  isSelectable?: boolean;
  isDisabled?: boolean;
  /** No vibration. */
  isSilent?: boolean;
  /** Replaces the English texts. */
  labels?: Partial<SwipeReplyLabels>;
}

const SwipeReplyRoot = (props: SwipeReplyRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "defaultReaction",
    "isDisabled",
    "isOwn",
    "isSelectable",
    "isSilent",
    "labels",
    "onReactionChange",
    "onReply",
    "reaction",
    "reactions",
  ]);
  const root = createRef<HTMLDivElement>();
  const isOpen = signal(false);
  const id = createId();
  const state = controllable(
    accessorIfLive(local, "reaction") as string | null | (() => string | null) | undefined,
    local.defaultReaction ?? null,
    (next: string | null) => local.onReactionChange?.(next),
  );
  const reactions = () => local.reactions ?? REACTIONS;
  const current = () => {
    const value = state.value();
    return value === null ? undefined : reactions().find((reaction) => reaction.id === value);
  };
  const word = <K extends keyof SwipeReplyLabels>(key: K): SwipeReplyLabels[K] => local.labels?.[key] ?? LABELS[key];

  let message: SwipeReplyController | undefined;
  const attach = (): SwipeReplyController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (message ??= attachSwipeReply(element, {
        get onReply() {
          return untrack(() => local.onReply);
        },
        get hasReactions() {
          return untrack(() => reactions().length > 0);
        },
        get isSelectable() {
          return untrack(() => local.isSelectable);
        },
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        onOpenChange: (isOn) => isOpen.set(isOn),
        onReact: (next) => setControlledValue(state, next),
      }));
    });
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => message?.destroy());

  return (
    <div
      {...rest}
      ref={root}
      class={swipeReplyVariants({ isOwn: local.isOwn }).base({ class: local.class })}
      data-slot="swipe-reply"
      data-swipe-reply=""
      data-selectable={local.isSelectable ? "" : undefined}
      onPointerDown={(event) => attach()?.press(event)}
      onKeyDown={(event) => attach()?.key(event)}
    >
      <div class={SLOTS.content()} data-slot="swipe-reply-content" data-reply-content="" id={id}>
        <span class={SLOTS.arrow()} data-slot="swipe-reply-arrow" data-reply-arrow="" aria-hidden="true">
          <Icon icon={Reply} />
        </span>
        {local.children}
        <Show when={current()}>
          {(reaction) => (
            <span
              class={SLOTS.badge()}
              data-slot="swipe-reply-badge"
              data-reaction-badge={reaction().id}
              data-color={reaction().color ?? "default"}
              data-filled={reaction().isFilled ? "" : undefined}
              role="img"
              aria-label={reaction().label}
            >
              <span class={SLOTS.badgeSpot()} data-reaction-spot="" />
              <Icon icon={reaction().icon} />
            </span>
          )}
        </Show>
      </div>
      <div class={SLOTS.actions()} data-slot="swipe-reply-actions">
        <Show when={local.onReply !== undefined}>
          <button
            type="button"
            class={SLOTS.action()}
            data-slot="swipe-reply-reply-button"
            aria-label={word("reply")}
            aria-describedby={id}
            disabled={local.isDisabled}
            onClick={() => attach()?.reply()}
          >
            <Icon icon={Reply} />
          </button>
        </Show>
        <Show when={reactions().length > 0}>
          <button
            type="button"
            class={SLOTS.action()}
            data-slot="swipe-reply-react-button"
            aria-label={word("react")(current()?.label)}
            aria-describedby={id}
            aria-expanded={isOpen() ? "true" : "false"}
            disabled={local.isDisabled}
            onClick={() => attach()?.open()}
          >
            <Icon icon={SmilePlus} />
          </button>
        </Show>
      </div>
      <Show when={isOpen()}>
        <div
          class={SLOTS.bar()}
          data-slot="swipe-reply-bar"
          data-reaction-bar=""
          data-side={local.isOwn ? "end" : "start"}
          role="toolbar"
          aria-label={word("reactions")}
        >
          <For each={reactions()} by={(reaction) => reaction.id}>
            {(reaction) => (
              <button
                type="button"
                class={SLOTS.reaction()}
                data-slot="swipe-reply-reaction"
                data-reaction={reaction().id}
                data-color={reaction().color ?? "default"}
                data-filled={reaction().isFilled ? "" : undefined}
                aria-label={reaction().label}
                aria-pressed={current()?.id === reaction().id ? "true" : "false"}
                onClick={(event) => attach()?.pick(event.currentTarget)}
              >
                <Icon icon={reaction().icon} />
              </button>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SwipeReply Quote
 * -----------------------------------------------------------------------------------------------*/
interface SwipeReplyQuoteProps extends Omit<DivProps, "children"> {
  /** The message that is being answered, one line of it. `null` or left out: the box is closed. */
  text?: string | null;
  /** Who wrote it. */
  author?: string | null;
  /** The cross was pressed: set `text` to `null`. The focus goes to the text field after the box. */
  onDismiss?: () => void;
  /** Name of the cross. @default "Cancel reply" */
  dismissLabel?: string;
}

const SwipeReplyQuote = (props: SwipeReplyQuoteProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["author", "class", "dismissLabel", "onDismiss", "text"]);
  const box = createRef<HTMLDivElement>();
  const isOpen = () => local.text != null;
  // The words stay while the box closes.
  let last: { text?: string | null; author?: string | null } = {};
  const shown = () => (local.text == null ? last : (last = { text: local.text, author: local.author }));

  let was = untrack(isOpen);
  let height = 0;
  clientEffect(
    () => {
      const isOn = isOpen();
      const element = box();
      if (!element || isOn === was) return;
      was = isOn;
      height = moveQuote(element, isOn, isOn ? 0 : height);
    },
    { when: "interaction" },
  );
  const dismiss = () => {
    const element = box();
    const fields = element?.parentElement?.querySelectorAll<HTMLElement>("textarea, input, [contenteditable=true]") ?? [];
    local.onDismiss?.();
    for (const field of fields) if (element!.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING) return field.focus();
  };

  return (
    <div
      {...rest}
      ref={box}
      class={composeSlotClassName(SLOTS.quote, local.class)}
      data-slot="swipe-reply-quote"
      data-reply-quote=""
      data-open={isOpen() ? "" : undefined}
    >
      <div class={SLOTS.quoteBox()} data-slot="swipe-reply-quote-box">
        <span class={SLOTS.quoteIcon()} data-reply-quote-icon="" aria-hidden="true">
          <Icon icon={Reply} />
        </span>
        <div class={SLOTS.quoteBody()} data-slot="swipe-reply-quote-body" data-reply-quote-text="">
          <Show when={shown().author}>
            <span class={SLOTS.quoteAuthor()} data-slot="swipe-reply-quote-author" data-flight-line="author">
              {shown().author}
            </span>
          </Show>
          <span class={SLOTS.quoteText()} data-slot="swipe-reply-quote-text" data-flight-line="text">
            {shown().text}
          </span>
        </div>
        <button
          type="button"
          class={SLOTS.quoteDismiss()}
          data-slot="swipe-reply-quote-dismiss"
          aria-label={local.dismissLabel ?? "Cancel reply"}
          onClick={dismiss}
        >
          <Icon icon={X} />
        </button>
      </div>
    </div>
  );
};

export { SwipeReplyRoot, SwipeReplyQuote };
export type { SwipeReplyRootProps, SwipeReplyQuoteProps, SwipeReplyReaction, SwipeReplyLabels };
