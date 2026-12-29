import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Ellipsis, X } from "lucide";

import { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";

const SLOTS = promptInputVariants();

/** A small button beside a prompt in the queue. */
export const PromptInputQueueItemAction = (props: ButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "variant", "size", "isIconOnly"]);
  return (
    <ButtonRoot
      variant={local.variant ?? "ghost"}
      size={local.size ?? "sm"}
      isIconOnly={local.isIconOnly ?? true}
      class={composeTwRenderProps(local.class as never, SLOTS.queueItemAction())}
      data-slot="prompt-input-queue-item-action"
      {...rest}
    />
  );
};

/** The button that takes a prompt out of the queue. */
export const PromptInputQueueItemRemove = (props: ButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "aria-label"]);
  return (
    <PromptInputQueueItemAction aria-label={local["aria-label"] ?? "Remove from queue"} {...rest}>
      {local.children ?? <Icon icon={X} size={14} aria-hidden="true" />}
    </PromptInputQueueItemAction>
  );
};

/** The button that opens more actions for a prompt. */
export const PromptInputQueueItemMore = (props: ButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "aria-label"]);
  return (
    <PromptInputQueueItemAction aria-label={local["aria-label"] ?? "More actions"} {...rest}>
      {local.children ?? <Icon icon={Ellipsis} size={14} aria-hidden="true" />}
    </PromptInputQueueItemAction>
  );
};
