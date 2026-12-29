import { Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { swipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useMessage } from "./context.ts";
import { ReactionIcon } from "./reaction-icon.tsx";
import type { SwipeReplyReactionState } from "./reaction-icon.tsx";

const SLOTS = swipeReplyVariants();

/** Props of the reaction on the corner of the message. */
export interface SwipeReplyBadgeProps extends ElementProps<"span"> {
  /** A drawing of yours. A function gets the reaction, and ours as `defaultChildren()`. @default a disc with the icon */
  children?: Content | ((state: SwipeReplyReactionState) => Content);
}

/** The reaction on the corner of the message. Nothing is there without one. */
export const SwipeReplyBadge = (props: SwipeReplyBadgeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { find, state } = useMessage("SwipeReply.Badge");
  return (
    <Show when={find(state.reaction())}>
      {(reaction) => {
        /** Draws the disc with the icon that comes flying. */
        const defaultChildren = (): Content => (
          <>
            <span class={SLOTS.badgeSpot()} data-reaction-spot="" />
            <ReactionIcon reaction={reaction()} />
          </>
        );
        return (
          <span
            role="img"
            aria-label={reaction().label}
            data-slot="swipe-reply-badge"
            {...rest}
            class={composeSlotClassName(SLOTS.badge, local.class)}
            data-reaction-badge={reaction().id}
            data-color={reaction().color ?? "default"}
            data-filled={reaction().isFilled ? "" : undefined}
          >
            {local.children === undefined
              ? defaultChildren()
              : renderChildren(local.children, { reaction, isPicked: () => true, defaultChildren })}
          </span>
        );
      }}
    </Show>
  );
};
