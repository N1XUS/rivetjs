import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { chatToolVariants } from "../../../styles/src/components/chat-tool/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { readGiven } from "../../utils/given.ts";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { ButtonRoot } from "../button/button.tsx";
import { ChatToolContext } from "./context.ts";

const SLOTS = chatToolVariants();

/** Props of the question with its two answers. */
export interface ChatToolApprovalProps extends PartProps<"div"> {
  /** Called when somebody lets the tool run. */
  onApprove?: () => void;
  /** Called when somebody says no to the tool. */
  onReject?: () => void;
  /** What stands on the button for yes. @default labels.approve */
  approveLabel?: Content;
  /** What stands on the button for no. @default labels.reject */
  rejectLabel?: Content;
  /** Yes deletes or overwrites something: its button is red. */
  isDestructive?: boolean;
  /** The answer is being sent: both buttons take no press, Approve shows that it works. Value or accessor. */
  isPending?: boolean | (() => boolean);
  /** Both buttons disabled (offline, paused). Value or accessor. */
  isDisabled?: boolean | (() => boolean);
}

/** The two answers, with a line above them if there is something to say. Inside a ChatTool it folds away once it is answered. */
export const ChatToolApproval = (props: ChatToolApprovalProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "approveLabel",
    "children",
    "class",
    "isDestructive",
    "isDisabled",
    "isPending",
    "onApprove",
    "onReject",
    "rejectLabel",
  ]);
  const context = useContext(ChatToolContext);
  return (
    <div class={SLOTS.fold()} inert={!context.asks()}>
      <div data-slot="chat-tool-approval" {...rest} class={composeSlotClassName(SLOTS.approval, local.class)}>
        {local.children != null ? <div class={SLOTS.approvalText()}>{local.children}</div> : null}
        <div class={SLOTS.approvalActions()}>
          <ButtonRoot
            variant="secondary"
            isDisabled={!!readGiven(local.isDisabled) || !!readGiven(local.isPending)}
            onPress={() => local.onReject?.()}
          >
            {local.rejectLabel ?? context.label("reject")}
          </ButtonRoot>
          <ButtonRoot
            variant={local.isDestructive ? "danger" : "primary"}
            isDisabled={!!readGiven(local.isDisabled)}
            isPending={!!readGiven(local.isPending)}
            onPress={() => local.onApprove?.()}
          >
            {local.approveLabel ?? context.label("approve")}
          </ButtonRoot>
        </div>
      </div>
    </div>
  );
};
