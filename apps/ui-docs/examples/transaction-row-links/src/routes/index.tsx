import { TransactionRow } from "@rivetjs/ui/transaction-row";

export const head = { title: "TransactionRow: Links" };

// #region demo
export function Links() {
  return (
    <TransactionRow.List class="w-full max-w-sm">
      <TransactionRow title="Green Corner" description="Today, 09:12" amount={-1265} currency="EUR" href="#payment-1" />
      <TransactionRow title="Studio Lumen" description="Yesterday, 11:47" amount={-8640} currency="EUR" href="#payment-2" />
    </TransactionRow.List>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Links />
    </div>
  );
}
