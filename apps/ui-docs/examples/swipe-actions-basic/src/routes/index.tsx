import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { SwipeActions } from "@rivetjs/ui/swipe-actions";
import { Archive, Flag, Pin } from "lucide";

export const head = { title: "SwipeActions: Usage" };

// #region demo
export function Basic() {
  const status = signal("Swipe the row to either side.");
  return (
    <div id="swipe-basic" class="flex w-full max-w-sm flex-col gap-3">
      <SwipeActions class="rounded-2xl shadow-surface">
        <SwipeActions.Start>
          <SwipeActions.Action color="accent" icon={<Icon icon={Pin} />} aria-label="Pin the invoice" onAction={() => status.set("Pinned")}>
            Pin
          </SwipeActions.Action>
        </SwipeActions.Start>
        <SwipeActions.End>
          <SwipeActions.Action color="warning" icon={<Icon icon={Flag} />} aria-label="Flag the invoice" onAction={() => status.set("Flagged")}>
            Flag
          </SwipeActions.Action>
          <SwipeActions.Action color="success" icon={<Icon icon={Archive} />} aria-label="Archive the invoice" onAction={() => status.set("Archived")}>
            Archive
          </SwipeActions.Action>
        </SwipeActions.End>
        <SwipeActions.Content>
          <p class="text-sm font-medium">Invoice 1042</p>
          <p class="text-sm text-muted">Due on Friday, 480 €</p>
        </SwipeActions.Content>
      </SwipeActions>
      <p id="swipe-basic-status" class="text-center text-sm text-muted" role="status">
        {status}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Basic />
    </div>
  );
}
