import { Icon } from "@rivetjs/kit/icon";
import { Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Reply, SmilePlus } from "lucide";

import { swipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useMessage } from "./context.ts";
import type { ButtonProps, SwipeReplyButtonProps } from "./props.ts";

const SLOTS = swipeReplyVariants();

/** Props of the row of buttons beside the message. */
export interface SwipeReplyActionsProps extends PartProps<"div"> {
  /** The buttons, with yours among them. @default `SwipeReply.ReplyButton` and `SwipeReply.ReactButton` */
  children?: Content;
}

/** Seen while a mouse is over the message or the focus is in it. A screen reader always has them. */
export const SwipeReplyActions = (props: SwipeReplyActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div data-slot="swipe-reply-actions" {...rest} class={composeSlotClassName(SLOTS.actions, local.class)}>
      {local.children ?? (
        <>
          <SwipeReplyReplyButton />
          <SwipeReplyReactButton />
        </>
      )}
    </div>
  );
};

/** Props of a button of your own beside the message. */
export interface SwipeReplyActionProps extends ButtonProps {
  /** An icon for what the button does. */
  children?: Content;
}

/** A button of your own among them, for example Copy. */
export const SwipeReplyAction = (props: SwipeReplyActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled"]);
  const { id, isDisabled } = useMessage("SwipeReply.Action");
  return (
    <button
      type="button"
      data-slot="swipe-reply-action"
      aria-describedby={id}
      {...rest}
      disabled={isDisabled() || local.disabled}
      class={composeSlotClassName(SLOTS.action, local.class)}
    >
      {local.children}
    </button>
  );
};

/** Answers the message. Nothing is there without `onReply`. */
export const SwipeReplyReplyButton = (props: SwipeReplyButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick"]);
  const { canReply, id, isDisabled, label, state } = useMessage("SwipeReply.ReplyButton");
  return (
    <Show when={canReply()}>
      {() => (
        <button
          type="button"
          data-slot="swipe-reply-reply-button"
          aria-label={label("reply")}
          aria-describedby={id}
          {...rest}
          disabled={isDisabled() || local.disabled}
          class={composeSlotClassName(SLOTS.action, local.class)}
          data-reply-button=""
          onClick={(event) => {
            if (appFirst(local.onClick, event)) state.reply();
          }}
        >
          {local.children ?? <Icon icon={Reply} />}
        </button>
      )}
    </Show>
  );
};

/** Opens the bar. Nothing is there without `reactions`. */
export const SwipeReplyReactButton = (props: SwipeReplyButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick"]);
  const { find, id, isDisabled, label, reactions, state } = useMessage("SwipeReply.ReactButton");
  return (
    <Show when={reactions().length > 0}>
      {() => (
        <button
          type="button"
          data-slot="swipe-reply-react-button"
          aria-label={label("react")(find(state.reaction())?.label)}
          aria-describedby={id}
          {...rest}
          disabled={isDisabled() || local.disabled}
          class={composeSlotClassName(SLOTS.action, local.class)}
          aria-expanded={state.isOpen() ? "true" : "false"}
          onClick={(event) => {
            if (appFirst(local.onClick, event)) state.open();
          }}
        >
          {local.children ?? <Icon icon={SmilePlus} />}
        </button>
      )}
    </Show>
  );
};
