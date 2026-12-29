import { TransactionRow } from "@rivetjs/ui/transaction-row";

export const head = { title: "TransactionRow: Several open" };

// #region demo
export function SeveralOpen() {
  return (
    <TransactionRow.List class="w-full max-w-sm" isMultiple>
      <TransactionRow title="Green Corner" description="Today, 09:12" amount={-1265} currency="EUR" defaultOpen>
        <TransactionRow.Detail label="Bread, eggs">€12.65</TransactionRow.Detail>
      </TransactionRow>
      <TransactionRow title="Studio Lumen" description="Yesterday, 11:47" amount={-8640} currency="EUR">
        <TransactionRow.Detail label="Desk lamp">€86.40</TransactionRow.Detail>
      </TransactionRow>
      <TransactionRow title="Mia Hartmann" description="Sunday, 20:31" amount={2160} currency="EUR">
        <TransactionRow.Detail label="For">Dinner at Ombra</TransactionRow.Detail>
      </TransactionRow>
    </TransactionRow.List>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <SeveralOpen />
    </div>
  );
}
