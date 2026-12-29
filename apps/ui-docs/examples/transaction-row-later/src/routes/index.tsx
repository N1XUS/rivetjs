import { signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { Skeleton } from "@rivetjs/ui/skeleton";
import { TransactionRow } from "@rivetjs/ui/transaction-row";

export const head = { title: "TransactionRow: Receipt on request" };

// #region demo
export function OnRequest() {
  const lines = signal<readonly (readonly [string, string])[]>([]);
  const load = (isOpen: boolean) => {
    if (!isOpen || lines().length) return;
    // Your server answers here.
    setTimeout(
      () =>
        lines.set([
          ["Desk lamp", "€79.00"],
          ["Delivery", "€7.40"],
        ]),
      700,
    );
  };
  return (
    <TransactionRow.List class="w-full max-w-sm">
      <TransactionRow title="Studio Lumen" description="Yesterday, 11:47" amount={-8640} currency="EUR" isExpandable onOpenChange={load}>
        <div class="min-h-18">
          <Show when={lines().length} fallback={<Skeleton class="mt-2 h-14 w-full rounded-lg" />}>
            <For each={lines()} by={([label]) => label}>
              {(line) => <TransactionRow.Detail label={line()[0]}>{line()[1]}</TransactionRow.Detail>}
            </For>
          </Show>
        </div>
      </TransactionRow>
    </TransactionRow.List>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <OnRequest />
    </div>
  );
}
