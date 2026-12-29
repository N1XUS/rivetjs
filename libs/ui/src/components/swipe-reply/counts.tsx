import { untrack } from "@rivetjs/reactivity";
import { bindRef, For, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { swipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { rolledText } from "../../utils/rolled-text.ts";
import type { PartProps } from "../../utils/part-props.ts";
import { useMessage } from "./context.ts";
import { moveCounts } from "./counts-motion.ts";
import type { ButtonProps } from "./props.ts";
import { ReactionIcon } from "./reaction-icon.tsx";
import type { SwipeReplyReaction } from "./reactions.ts";

const SLOTS = swipeReplyVariants();
/** The digits roll after the mark has set off, in milliseconds. */
const ROLL_DELAY = 60;

/** Props of the row with a number for each reaction. */
export interface SwipeReplyCountsProps extends PartProps<"div"> {
  /** How many people chose what, by the id of the reaction, you included. Those without a number are left out. */
  counts?: Readonly<Record<string, number>>;
  /** The reactions of the row. @default one `SwipeReply.Count` for each of `counts`, in the order of `reactions` */
  children?: Content;
}

/** In place of the badge when several people react: every reaction with its number. */
export const SwipeReplyCounts = (props: SwipeReplyCountsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "counts", "ref"]);
  const { reactions, state } = useMessage("SwipeReply.Counts");
  /** Lists the reactions that somebody has chosen. */
  const chosen = (): SwipeReplyReaction[] => reactions().filter(({ id }) => (local.counts?.[id] ?? 0) > 0);
  /** Puts everything the row shows into one text, which changes when the row does. */
  const contentOfRow = (): string =>
    JSON.stringify([state.reaction(), chosen().map(({ id }) => [id, local.counts?.[id]])]);
  const row = typeof document === "undefined" ? undefined : moveCounts(contentOfRow);
  return (
    <Show when={local.children !== undefined || chosen().length > 0}>
      {() => (
        <div
          data-slot="swipe-reply-counts"
          {...rest}
          ref={(element) => {
            row?.(element);
            bindRef(element, local.ref as never);
          }}
          class={composeSlotClassName(SLOTS.counts, local.class)}
        >
          <span aria-hidden="true" class={SLOTS.pill()} data-reaction-pill="" />
          {local.children ?? (
            <For each={chosen()} by={(reaction) => reaction.id}>
              {(reaction) => (
                <SwipeReplyCount reaction={reaction().id} count={local.counts?.[reaction().id] ?? 0} />
              )}
            </For>
          )}
        </div>
      )}
    </Show>
  );
};

/** Props of one reaction with its number. */
export interface SwipeReplyCountProps extends ButtonProps {
  /** Id of the reaction, as in `reactions` of the root. */
  reaction: string;
  /** How many people chose it, you included. */
  count: number;
  /** What stands after the icon. @default the number */
  children?: Content;
}

/** A reaction with its number. A press adds yours or takes it back. */
export const SwipeReplyCount = (props: SwipeReplyCountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "count", "disabled", "onClick", "reaction"]);
  const { find, isDisabled, label, state } = useMessage("SwipeReply.Count");
  /** Finds the reaction, nothing for an id that is not offered. */
  const reaction = (): SwipeReplyReaction | undefined => find(local.reaction);
  const number = rolledText({ delay: ROLL_DELAY });
  return (
    <button
      type="button"
      aria-label={label("count")(reaction()?.label ?? "", local.count)}
      data-slot="swipe-reply-count"
      {...rest}
      disabled={isDisabled() || local.disabled}
      class={composeSlotClassName(SLOTS.count, local.class)}
      aria-pressed={state.reaction() === local.reaction ? "true" : "false"}
      data-reaction-count={local.reaction}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.pick(untrack(() => local.reaction));
      }}
    >
      <span aria-hidden="true" class={SLOTS.plate()} data-reaction-plate="" />
      <span
        aria-hidden="true"
        class={SLOTS.countIcon()}
        data-reaction-icon=""
        data-color={reaction()?.color ?? "default"}
        data-filled={reaction()?.isFilled ? "" : undefined}
      >
        <ReactionIcon reaction={reaction()} />
      </span>
      {local.children ?? (
        <span ref={(element) => number.on(element)}>{number.show(local.count, local.count)}</span>
      )}
    </button>
  );
};
