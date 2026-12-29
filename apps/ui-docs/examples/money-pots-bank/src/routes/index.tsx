import { Card } from "@rivetjs/ui/card";
import { MoneyPots } from "@rivetjs/ui/money-pots";

export const head = { title: "MoneyPots: The bank answers" };

// #region demo
const pots = [
  { id: "daily", name: "Everyday", amount: 84000 },
  { id: "trip", name: "Trip", amount: 28000, goal: 60000 },
  { id: "fixed", name: "12 months", amount: 150000 },
];

/** Your bank answers here. */
const transfer = (from: string) => new Promise<void>((resolve, reject) => setTimeout(() => (from === "fixed" ? reject(new Error("Locked")) : resolve()), 900));

export function Transfer() {
  return (
    <Card class="w-full max-w-sm p-5">
      <MoneyPots
        amounts={[10000]}
        currency="EUR"
        labels={{ failed: (from, _to, amount) => `Locked until June. ${amount} stays in ${from}` }}
        pots={pots}
        onMove={transfer}
      />
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Transfer />
    </div>
  );
}
