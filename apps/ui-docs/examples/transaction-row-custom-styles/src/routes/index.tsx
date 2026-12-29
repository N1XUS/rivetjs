import { TransactionRow } from "@rivetjs/ui/transaction-row";

export const head = { title: "TransactionRow: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <TransactionRow.List class="w-full max-w-sm">
      <TransactionRow title="Green Corner" description="Today, 09:12" amount={-1265} currency="EUR" style={{ "--transaction-row-scale": "1.3" }}>
        {() => (
          <>
            <TransactionRow.Head>
              <TransactionRow.Thumb>
                <TransactionRow.Picture class="rounded-full bg-accent-soft text-accent-soft-foreground" />
              </TransactionRow.Thumb>
              <TransactionRow.Name />
              <TransactionRow.Amount class="font-mono" />
            </TransactionRow.Head>
            <TransactionRow.Receipt class="font-mono text-xs">
              <TransactionRow.Detail label="Oranges, 2 kg">€5.80</TransactionRow.Detail>
              <TransactionRow.Detail label="Bread, eggs">€6.85</TransactionRow.Detail>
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
      <CustomStyles />
    </div>
  );
}
