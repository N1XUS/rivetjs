import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Flag } from "lucide";

import { checkpointVariants } from "../../../styles/src/components/checkpoint/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { StatusLine } from "../../utils/status-line.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { useCheckpointContext } from "./context.ts";

const SLOTS = checkpointVariants();

/** Props of the line and of the block with the later messages. */
export type CheckpointPartProps = PartProps<"div">;

/** The line across the conversation: a flag, the words and the button. */
export const CheckpointLine = (props: CheckpointPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div data-slot="checkpoint-line" {...rest} class={composeSlotClassName(SLOTS.line, local.class)}>
      {local.children ?? (
        <>
          <Icon icon={Flag} size={16} class={SLOTS.icon()} />
          <CheckpointText />
          <CheckpointAction />
        </>
      )}
    </div>
  );
};

/** Says when it was saved, or how many messages are set aside. Screen readers hear a change. */
export const CheckpointText = (props: ElementProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { text } = useCheckpointContext("Checkpoint.Text");
  return (
    <span
      data-slot="checkpoint-text"
      role="status"
      {...rest}
      class={composeSlotClassName(SLOTS.text, local.class)}
    >
      <StatusLine words={text()} />
    </span>
  );
};

/** Props of the button on the line. */
export interface CheckpointActionProps extends Omit<ButtonRootProps, "class" | "children"> {
  /** Words of yours for both ways. @default "Go back here" or "Bring back" */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The button that goes back, and afterwards brings the later messages back. */
export const CheckpointAction = (props: CheckpointActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { actionLabel, bringBack, goBack, isBack } = useCheckpointContext("Checkpoint.Action");
  return (
    <ButtonRoot
      data-slot="checkpoint-action"
      size="sm"
      variant="ghost"
      onPress={() => (untrack(isBack) ? bringBack() : goBack())}
      {...rest}
      class={composeSlotClassName(SLOTS.action, local.class)}
    >
      {local.children ?? <StatusLine words={actionLabel()} />}
    </ButtonRoot>
  );
};

/** The messages after the checkpoint. They fold under its line, and stay in the page out of reach. */
export const CheckpointLater = (props: CheckpointPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { isBack } = useCheckpointContext("Checkpoint.Later");
  return (
    <div
      data-slot="checkpoint-later"
      {...rest}
      class={composeSlotClassName(SLOTS.later, local.class)}
      inert={isBack()}
    >
      <div class={SLOTS.clip()}>
        <div class={SLOTS.messages()}>{local.children}</div>
      </div>
    </div>
  );
};
