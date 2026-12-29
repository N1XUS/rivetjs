import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { TransactionRow } from "@rivetjs/ui/transaction-row";

export const head = { title: "TransactionRow: Controlled" };

// #region demo
export function Controlled() {
  const isOpen = signal(false);
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <Button id="turn" class="self-start" size="sm" variant="secondary" onPress={() => isOpen.set(!isOpen())}>
        {isOpen() ? "Close the receipt" : "Open the receipt"}
      </Button>
      <TransactionRow.List>
        <TransactionRow title="Studio Lumen" description="Yesterday, 11:47" amount={-8640} currency="EUR" isOpen={isOpen}>
          <TransactionRow.Detail label="Desk lamp">€79.00</TransactionRow.Detail>
          <TransactionRow.Detail label="Delivery">€7.40</TransactionRow.Detail>
        </TransactionRow>
      </TransactionRow.List>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Controlled />
    </div>
  );
}
