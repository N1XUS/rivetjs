import { signal } from "@rivetjs/reactivity";
import { SwipeActions } from "@rivetjs/ui/swipe-actions";

export const head = { title: "SwipeActions: Custom Styles" };

// #region demo
export function Plant() {
  const status = signal("Swipe the row to the left");
  return (
    <div class="flex w-full max-w-sm flex-col gap-3 text-center">
      <SwipeActions
        id="plant"
        class="rounded-lg border border-emerald-700/30 [--swipe-actions-background:var(--color-emerald-50)] [--swipe-actions-size:104px]"
        allowsFullSwipe={false}
        isSilent
        onOpenChange={(side) => side && status.set("Open")}
      >
        <SwipeActions.End>
          <SwipeActions.Action
            class="text-sm [--swipe-actions-action-background:var(--color-emerald-200)] [--swipe-actions-action-foreground:var(--color-emerald-950)]"
            onAction={() => status.set("Tomorrow at nine")}
          >
            Remind me tomorrow
          </SwipeActions.Action>
          <SwipeActions.Action
            class="text-sm [--swipe-actions-action-background:var(--color-emerald-800)] [--swipe-actions-action-foreground:white]"
            onAction={() => status.set("Watered today")}
          >
            Watered
          </SwipeActions.Action>
        </SwipeActions.End>
        <SwipeActions.Content class="text-start text-emerald-950">
          <p class="text-sm font-medium">Fern on the stairs</p>
          <p class="text-sm opacity-70">Dry since Monday</p>
        </SwipeActions.Content>
      </SwipeActions>
      <p id="plant-status" class="text-sm text-muted" role="status">
        {status()}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Plant />
    </div>
  );
}
