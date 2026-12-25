import { Card } from "@rivetjs/ui/card";
import { MoneyPots } from "@rivetjs/ui/money-pots";

export const head = { title: "MoneyPots: Three pots" };

// #region demo
const pots = [
  { id: "lisbon", name: "Lisbon", amount: 64000, goal: 90000 },
  { id: "bike", name: "Bike", amount: 32000, goal: 120000 },
  { id: "roof", name: "Roof", amount: 215000, goal: 400000 },
];

export function Savings() {
  return (
    <Card class="w-full max-w-sm p-5">
      <MoneyPots currency="EUR" pots={pots} />
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Savings />
    </div>
  );
}
