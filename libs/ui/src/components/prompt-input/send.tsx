import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleAlert } from "lucide";

import { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { readGiven } from "../../utils/given.ts";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { isRunning, PromptInputContext, textOf } from "./context.ts";
import type { PromptInputStatus } from "./context.ts";

const SLOTS = promptInputVariants();

/** Props of the button that sends and stops, which take every other prop of a `Button`. */
export interface PromptInputSendProps extends Omit<ButtonRootProps, "onPress"> {
  /** Names the button for screen readers. @default "Send message" */
  "aria-label"?: string;
  /** Accessible name while submitted / streaming. @default "Stop generating" */
  stopLabel?: string;
}

/** Sends the text, and stops the run while there is one. It is off while there is nothing to send. */
export const PromptInputSend = (props: PromptInputSendProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "aria-label",
    "stopLabel",
    "variant",
    "size",
    "isIconOnly",
    "isDisabled",
  ]);
  const context = useContext(PromptInputContext);
  /** Reads how the run stands. */
  const status = (): PromptInputStatus => context.status?.() ?? "ready";
  const sendLabel = local["aria-label"] ?? "Send message";
  const stopLabel = local.stopLabel ?? "Stop generating";
  /** Tells whether a press would do nothing. */
  const isDisabled = (): boolean => {
    if (readGiven(local.isDisabled) || context.disabled?.()) return true;
    const isEmpty = !textOf(context).trim();
    return isEmpty && !isRunning(status());
  };
  return (
    <ButtonRoot
      variant={local.variant ?? "primary"}
      size={local.size ?? "sm"}
      isIconOnly={local.isIconOnly ?? true}
      class={composeTwRenderProps(local.class as never, SLOTS.send())}
      aria-label={() => (isRunning(status()) ? stopLabel : sendLabel)}
      isDisabled={isDisabled()}
      data-status={status}
      data-slot="prompt-input-send"
      onPress={(event) => {
        if (isRunning(status())) context.stop?.();
        else context.submit?.(event.target);
      }}
      {...rest}
    >
      {local.children ?? (
        <>
          <svg
            class={SLOTS.sendIcon()}
            data-icon="send"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <g data-part="shape">
              <path data-part="fill" d="M12 5 19 12 12 19 5 12Z" />
              <path d="m5 12 7-7 7 7" />
              <line data-part="arm" x1="12" y1="19" x2="12" y2="5" />
              <line data-part="arm" x1="12" y1="19" x2="12" y2="5" />
            </g>
          </svg>
          <Icon icon={CircleAlert} size={16} class={SLOTS.sendIcon()} data-icon="error" aria-hidden="true" />
        </>
      )}
    </ButtonRoot>
  );
};
