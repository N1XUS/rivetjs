import { createId } from "@rivetjs/cdk/id";
import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { attachSwipeReply } from "@rivetjs/cdk/swipe-reply";
import type { SwipeReplyController } from "@rivetjs/cdk/swipe-reply";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Reply } from "lucide";

import { swipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { SwipeReplyActions } from "./actions.tsx";
import { SwipeReplyBadge } from "./badge.tsx";
import { SwipeReplyBar } from "./bar.tsx";
import { SwipeReplyContext } from "./context.ts";
import type { SwipeReplyContextValue, SwipeReplyState } from "./context.ts";
import { createControllerOptions } from "./controller-options.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { SwipeReplyLabels } from "./labels.ts";
import { DEFAULT_REACTIONS } from "./reactions.ts";
import type { SwipeReplyReaction } from "./reactions.ts";

const SLOTS = swipeReplyVariants();

/** What an app passes to `SwipeReply` around a chat message. */
export interface SwipeReplyRootProps extends PartProps<"div"> {
  /** The message: the root is as wide as this, so put it around the bubble. */
  children?: Content;
  /** The message was pulled far enough, or its Reply button pressed. Without it the message cannot be pulled. */
  onReply?: () => void;
  /** Id of the reaction on the message (controlled), `null` for none. */
  reaction?: string | null | Signal<string | null> | (() => string | null);
  /** Id of the reaction to start with, when the component holds it. */
  defaultReaction?: string | null;
  /** A reaction was picked. `null`: the one that was there was picked again. */
  onReactionChange?: (reaction: string | null) => void;
  /** What the bar offers, up to six. An empty list turns it off. @default heart, thumbs up, laugh, party */
  reactions?: readonly SwipeReplyReaction[];
  /** On the corner of the message. @default `SwipeReply.Badge`; `SwipeReply.Counts` when several people react */
  renderBadge?: (state: SwipeReplyState) => Content;
  /** The buttons that a mouse and a keyboard use. @default `SwipeReply.Actions` */
  renderActions?: (state: SwipeReplyState) => Content;
  /** What a hold opens over the message. @default `SwipeReply.Bar` */
  renderBar?: (state: SwipeReplyState) => Content;
  /** Your own message, on the far side: the reaction and the buttons go to its other corner. */
  isOwn?: boolean;
  /** Lets a mouse select the text. The mouse then neither pulls nor holds; it has the buttons. */
  isSelectable?: boolean;
  /** Turns off the gestures and the buttons. */
  isDisabled?: boolean;
  /** Turns off the ticks in the hand. */
  isSilent?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<SwipeReplyLabels>;
}

/** A chat message that is pulled aside to answer it and held for reactions. */
export const SwipeReplyRoot = (props: SwipeReplyRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "defaultReaction",
    "isDisabled",
    "isOwn",
    "isSelectable",
    "isSilent",
    "labels",
    "onKeyDown",
    "onPointerDown",
    "onReactionChange",
    "onReply",
    "reaction",
    "reactions",
    "ref",
    "renderActions",
    "renderBadge",
    "renderBar",
  ]);
  const root = createRef<HTMLDivElement>();
  const isOpen = signal(false);
  const id = createId();
  const reaction = controllable(
    accessorIfLive(local, "reaction") as string | null | (() => string | null) | undefined,
    local.defaultReaction ?? null,
    (next: string | null) => local.onReactionChange?.(next),
  );
  /** Lists what the bar offers: the reactions of the app, or ours. */
  const reactions = (): readonly SwipeReplyReaction[] => local.reactions ?? DEFAULT_REACTIONS;

  let attached: SwipeReplyController | undefined;
  /** Attaches the behaviour at its first use, or gives the one that is there. */
  const controller = (): SwipeReplyController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (attached ??= attachSwipeReply(
        element,
        createControllerOptions({ props: local, reactions, isOpen, reaction }),
      ));
    });
  clientEffect(() => void controller(), { when: "interaction" });
  onCleanup(() => attached?.destroy());

  const state: SwipeReplyState = {
    isOpen,
    reaction: reaction.value,
    reply: () => controller()?.reply(),
    open: () => controller()?.open(),
    close: () => controller()?.close(),
    pick(next) {
      if (untrack(() => local.isDisabled)) return;
      controller()?.close();
      setControlledValue(reaction, next === untrack(reaction.value) ? null : next);
    },
  };
  const context: SwipeReplyContextValue = {
    state,
    controller,
    id,
    reactions,
    find: (wanted) => (wanted === null ? undefined : reactions().find((offered) => offered.id === wanted)),
    label: (key) => local.labels?.[key] ?? DEFAULT_LABELS[key],
    canReply: () => local.onReply !== undefined,
    isDisabled: () => local.isDisabled,
    isOwn: () => local.isOwn,
  };
  return (
    <div
      data-slot="swipe-reply"
      {...rest}
      ref={(element) => {
        (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={swipeReplyVariants({ isOwn: local.isOwn }).base({ class: local.class })}
      data-swipe-reply=""
      data-selectable={local.isSelectable ? "" : undefined}
      onPointerDown={(event) => {
        local.onPointerDown?.(event);
        controller()?.press(event);
      }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) controller()?.key(event);
      }}
    >
      <Provider token={SwipeReplyContext} value={context}>
        <div class={SLOTS.content()} data-slot="swipe-reply-content" data-reply-content="" id={id}>
          <span class={SLOTS.arrow()} data-slot="swipe-reply-arrow" data-reply-arrow="" aria-hidden="true">
            <Icon icon={Reply} />
          </span>
          {local.children}
          {local.renderBadge ? () => local.renderBadge!(state) : <SwipeReplyBadge />}
        </div>
        {local.renderActions ? () => local.renderActions!(state) : <SwipeReplyActions />}
        <Show when={isOpen()}>{() => (local.renderBar ? local.renderBar(state) : <SwipeReplyBar />)}</Show>
      </Provider>
    </div>
  );
};
