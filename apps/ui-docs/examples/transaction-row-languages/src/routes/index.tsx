import { TransactionRow } from "@rivetjs/ui/transaction-row";

export const head = { title: "TransactionRow: Languages" };

// #region demo
const labels = {
  pending: "Wird bezahlt",
  settled: "Bezahlt",
  failed: "Abgelehnt",
  said: (title: string, amount: string, status: string) => `${title}, ${amount}, ${status}`,
};

export function Languages() {
  return (
    <TransactionRow.List class="w-full max-w-sm">
      <TransactionRow title="Bäckerei Lang" amount={-640} currency="EUR" labels={labels} locale="de-DE" status="pending" />
      <TransactionRow title="Gehalt" description="Montag" amount={125000} currency="EUR" labels={labels} locale="de-DE" />
      <TransactionRow title="Bonus" description="Sonntag" amount={450} formatAmount={(points) => `${points} Punkte`} labels={labels} locale="de-DE" />
    </TransactionRow.List>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Languages />
    </div>
  );
}
