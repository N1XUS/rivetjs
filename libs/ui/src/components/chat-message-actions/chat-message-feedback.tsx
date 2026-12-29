import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { Icon } from "@rivetjs/kit/icon";
import { untrack, type Signal } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { ThumbsDown, ThumbsUp } from "lucide";

import { chatMessageActionsVariants } from "../../../styles/src/components/chat-message-actions/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { hop } from "../../utils/hop.ts";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { ChatMessageAction } from "./chat-message-actions.tsx";

const SLOTS = chatMessageActionsVariants();

/** What a person said about the answer: it helped, it did not, or `null` for nothing yet. */
type ChatMessageFeedbackValue = "up" | "down" | null;

/** The words that screen readers say for the two thumbs, for another language or another tone. */
interface ChatMessageFeedbackLabels {
  /** Names the two thumbs together. @default "Did this help?" */
  group: string;
  /** Names the button with the thumb up. @default "Good answer" */
  up: string;
  /** Names the button with the thumb down. @default "Bad answer" */
  down: string;
}

const LABELS: ChatMessageFeedbackLabels = { group: "Did this help?", up: "Good answer", down: "Bad answer" };

/** Props of the two thumbs that ask if the answer helped. */
interface ChatMessageFeedbackProps extends Omit<
  JSX.IntrinsicElements["span"],
  "class" | "children" | "onChange"
> {
  /** What was said: a value, an accessor or a two-way Signal. */
  value?: ChatMessageFeedbackValue | Signal<ChatMessageFeedbackValue> | (() => ChatMessageFeedbackValue);
  /** What was said before, shown at the start while you do not set `value`. @default null */
  defaultValue?: ChatMessageFeedbackValue;
  /** Called with the thumb that was pressed, or with `null` when the word was taken back. */
  onChange?: (value: ChatMessageFeedbackValue) => void;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<ChatMessageFeedbackLabels>;
  /** Shows what was said and takes no press. */
  isDisabled?: boolean;
  /** The size of the two thumbs in px. @default 16 */
  iconSize?: number;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * Asks if the answer helped. The pressed thumb hops and stays, the other one leaves, and a second press
 * takes the word back.
 */
const ChatMessageFeedback = (props: ChatMessageFeedbackProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "value",
    "defaultValue",
    "onChange",
    "labels",
    "isDisabled",
    "iconSize",
    "class",
  ]);
  const state = controllable<ChatMessageFeedbackValue>(
    accessorIfLive(local, "value") as never,
    untrack(() => local.defaultValue) ?? null,
    (value) => local.onChange?.(value),
  );
  /** One of the two buttons, up or down. */
  const thumb = (name: "up" | "down"): JSX.Element => (
    <ChatMessageAction
      aria-label={local.labels?.[name] ?? LABELS[name]}
      aria-pressed={state.value() === name ? "true" : "false"}
      isDisabled={local.isDisabled}
      data-feedback={name}
      onPress={(event) => {
        const isTakenBack = untrack(state.value) === name;
        const icon = event.target.querySelector("svg");
        if (icon && !isTakenBack) hop(icon, name === "up" ? UP : DOWN);
        setControlledValue(state, isTakenBack ? null : name);
      }}
    >
      <Icon icon={name === "up" ? ThumbsUp : ThumbsDown} size={local.iconSize ?? 16} aria-hidden="true" />
    </ChatMessageAction>
  );
  return (
    <span
      role="group"
      aria-label={local.labels?.group ?? LABELS.group}
      data-slot="chat-message-feedback"
      {...rest}
      class={composeSlotClassName(SLOTS.feedback, local.class)}
      data-value={state.value() ?? undefined}
    >
      {thumb("up")}
      {thumb("down")}
    </span>
  );
};

/** The hop of the thumb up: height, turn in degrees, size and milliseconds. */
const UP = { height: 0.44, turn: -14, scale: 1.1, duration: 420 };
/** The hop of the thumb down, the same one downwards. */
const DOWN = { height: -0.44, turn: 14, scale: 1.1, duration: 420 };

export { ChatMessageFeedback };
export type { ChatMessageFeedbackProps, ChatMessageFeedbackLabels, ChatMessageFeedbackValue };
