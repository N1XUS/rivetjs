import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { swipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
import type { SwipeReplyReaction } from "./reactions.ts";

const SLOTS = swipeReplyVariants();

/** What the function child of `SwipeReply.Badge` and `SwipeReply.Reaction` gets. */
export interface SwipeReplyReactionState {
  /** The reaction that is drawn here. */
  reaction: () => SwipeReplyReaction;
  /** Whether it is the one on the message. */
  isPicked: () => boolean;
  /** Draws what we would show, to put something beside it. */
  defaultChildren: () => Content;
}

/** What `ReactionIcon` needs to draw a reaction. */
interface ReactionIconProps {
  /** The reaction to draw, nothing for one that is not offered. */
  reaction: SwipeReplyReaction | undefined;
}

/** Draws a reaction: this is what flies from the bar to the message. Only the kind that fits is made. */
export const ReactionIcon = (props: ReactionIconProps): JSX.Element => {
  /** Reads the icon again when the reaction changes. */
  const icon = (): SwipeReplyReaction["icon"] | undefined => props.reaction?.icon;
  return (
    <>
      <Show when={Array.isArray(icon())}>
        {() => <Icon icon={icon() as IconNode} data-reaction-icon="" />}
      </Show>
      <Show when={icon() !== undefined && !Array.isArray(icon())}>
        {() => (
          <span aria-hidden="true" class={SLOTS.icon()} data-reaction-icon="">
            <OwnIcon icon={icon() as OwnIconProps["icon"]} />
          </span>
        )}
      </Show>
    </>
  );
};

/** What `OwnIcon` needs to draw a reaction of the app. */
interface OwnIconProps {
  /** An emoji, or the function that draws a picture. */
  icon: string | (() => Content);
}

/** Draws an emoji or a picture of the app, which has no colour of ours. */
const OwnIcon = (props: OwnIconProps): JSX.Element => (
  <>{typeof props.icon === "function" ? props.icon() : props.icon}</>
);
