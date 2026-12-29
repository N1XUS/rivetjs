import { TransactionRow } from "@rivetjs/ui/transaction-row";

export const head = { title: "TransactionRow" };

// #region demo
export function Basic() {
  return (
    <TransactionRow.List class="w-full max-w-sm">
      <TransactionRow title="Green Corner" description="Today, 09:12" amount={-1265} currency="EUR">
        <TransactionRow.Detail label="Oranges, 2 kg">€5.80</TransactionRow.Detail>
        <TransactionRow.Detail label="Bread, eggs">€6.85</TransactionRow.Detail>
      </TransactionRow>
    </TransactionRow.List>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Basic />
    </div>
  );
}
