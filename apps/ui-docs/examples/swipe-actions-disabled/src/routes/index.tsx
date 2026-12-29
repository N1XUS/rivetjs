import { Icon } from "@rivetjs/kit/icon";
import { SwipeActions } from "@rivetjs/ui/swipe-actions";
import { Send, Trash2 } from "lucide";

export const head = { title: "SwipeActions: Disabled" };

// #region demo
const Actions = (props: { of: string; canSend?: boolean }) => (
  <SwipeActions.End>
    <SwipeActions.Action color="accent" icon={<Icon icon={Send} />} aria-label={`Send ${props.of}`} isDisabled={!props.canSend}>
      Send
    </SwipeActions.Action>
    <SwipeActions.Action color="danger" icon={<Icon icon={Trash2} />} aria-label={`Delete ${props.of}`}>
      Delete
    </SwipeActions.Action>
  </SwipeActions.End>
);

export function Outbox() {
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <SwipeActions id="sent" class="rounded-2xl shadow-surface" isDisabled>
        <Actions of="the invoice" canSend />
        <SwipeActions.Content>
          <p class="text-sm font-medium">Invoice 1042</p>
          <p class="text-sm text-muted">Is being sent, wait for it</p>
        </SwipeActions.Content>
      </SwipeActions>
      <SwipeActions id="draft" class="rounded-2xl shadow-surface">
        <Actions of="the draft" />
        <SwipeActions.Content>
          <p class="text-sm font-medium">Invoice 1043</p>
          <p class="text-sm text-muted">Has no address yet</p>
        </SwipeActions.Content>
      </SwipeActions>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Outbox />
    </div>
  );
}
