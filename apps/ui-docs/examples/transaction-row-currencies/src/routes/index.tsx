import { TransactionRow } from "@rivetjs/ui/transaction-row";

export const head = { title: "TransactionRow: Custom amount" };

// #region demo
export function PaidAbroad() {
  return (
    <TransactionRow.List class="w-full max-w-sm">
      <TransactionRow class="[--transaction-row-amount-top:4px]" title="Hotel Alma" description="Friday, 08:02" amount={-11480} currency="EUR">
        {() => (
          <>
            <TransactionRow.Head>
              <TransactionRow.Thumb />
              <TransactionRow.Name />
              <TransactionRow.Amount class="text-end">
                -€114.80
                <span class="block text-xs leading-4 font-normal text-muted">£97.20</span>
              </TransactionRow.Amount>
            </TransactionRow.Head>
            <TransactionRow.Receipt>
              <TransactionRow.Detail label="Rate">€1 = £0.8467</TransactionRow.Detail>
              <TransactionRow.Detail label="Fee">None</TransactionRow.Detail>
            </TransactionRow.Receipt>
          </>
        )}
      </TransactionRow>
    </TransactionRow.List>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <PaidAbroad />
    </div>
  );
}
