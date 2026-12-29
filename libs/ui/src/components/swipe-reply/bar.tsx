import { Icon } from "@rivetjs/kit/icon";
import { For, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Plus } from "lucide";

import { swipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useMessage } from "./context.ts";
import type { ButtonProps, SwipeReplyButtonProps } from "./props.ts";
import { ReactionIcon } from "./reaction-icon.tsx";
import type { SwipeReplyReactionState } from "./reaction-icon.tsx";
import type { SwipeReplyReaction } from "./reactions.ts";

const SLOTS = swipeReplyVariants();

/** Props of the bar that a hold opens. */
export interface SwipeReplyBarProps extends PartProps<"div"> {
  /** The buttons of the bar, at any depth. @default `SwipeReply.Reactions` */
  children?: Content;
}

/** What a hold opens. The finger slides over the buttons in it, whatever their width. */
export const SwipeReplyBar = (props: SwipeReplyBarProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { isOwn, label } = useMessage("SwipeReply.Bar");
  return (
    <div
      role="toolbar"
      aria-label={label("reactions")}
      data-slot="swipe-reply-bar"
      {...rest}
      class={composeSlotClassName(SLOTS.bar, local.class)}
      data-reaction-bar=""
      data-side={isOwn() ? "end" : "start"}
    >
      {local.children ?? <SwipeReplyReactions />}
    </div>
  );
};

/** Props of the list of reactions in the bar. */
export interface SwipeReplyReactionsProps {
  /** Draws one reaction of the bar, usually as `SwipeReply.Reaction`. @default `SwipeReply.Reaction` for each */
  children?: (reaction: () => SwipeReplyReaction) => Content;
}

/** All `reactions` of the message, one after the other. */
export const SwipeReplyReactions = (props: SwipeReplyReactionsProps): JSX.Element => {
  const { reactions } = useMessage("SwipeReply.Reactions");
  return (
    <For each={reactions()} by={(reaction) => reaction.id}>
      {(reaction) =>
        props.children ? props.children(reaction) : <SwipeReplyReactionButton reaction={reaction().id} />
      }
    </For>
  );
};

/** Props of one reaction in the bar. */
export interface SwipeReplyReactionProps extends Omit<ButtonProps, "children"> {
  /** Id of the reaction, as in `reactions` of the root. */
  reaction: string;
  /** A drawing of yours. A function gets the reaction, and ours as `defaultChildren()`. @default its icon */
  children?: Content | ((state: SwipeReplyReactionState) => Content);
}

/** One of the bar. Name, keys and the way to the message stay, whatever you draw in it. */
export const SwipeReplyReactionButton = (props: SwipeReplyReactionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "reaction"]);
  const { controller, find, state } = useMessage("SwipeReply.Reaction");
  return (
    <Show when={find(local.reaction)}>
      {(reaction) => {
        /** Tells whether this reaction is on the message. */
        const isPicked = (): boolean => state.reaction() === reaction().id;
        /** Draws the icon that flies to the message. */
        const defaultChildren = (): Content => <ReactionIcon reaction={reaction()} />;
        return (
          <button
            type="button"
            aria-label={reaction().label}
            data-slot="swipe-reply-reaction"
            {...rest}
            class={composeSlotClassName(SLOTS.reaction, local.class)}
            aria-pressed={isPicked() ? "true" : "false"}
            data-reaction={reaction().id}
            data-color={reaction().color ?? "default"}
            data-filled={reaction().isFilled ? "" : undefined}
            onClick={(event) => {
              const button = event.currentTarget as HTMLElement;
              if (appFirst(local.onClick, event)) controller()?.pick(button);
            }}
          >
            {local.children === undefined
              ? defaultChildren()
              : renderChildren(local.children, { reaction, isPicked, defaultChildren })}
          </button>
        );
      }}
    </Show>
  );
};

/** For something else in the bar, such as a list with more of them. The bar closes after `onClick`, unless that prevents it. */
export const SwipeReplyMore = (props: SwipeReplyButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick"]);
  const { label, state } = useMessage("SwipeReply.More");
  return (
    <button
      type="button"
      aria-label={label("more")}
      data-slot="swipe-reply-more"
      {...rest}
      class={composeSlotClassName(SLOTS.reaction, local.class)}
      data-color="default"
      data-reaction-more=""
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.close();
      }}
    >
      {local.children ?? <Icon icon={Plus} />}
    </button>
  );
};
