import { MoneyPots } from "@rivetjs/ui/money-pots";

export const head = { title: "MoneyPots" };

// #region demo
const pots = [
  { id: "daily", name: "Everyday", amount: 74000 },
  { id: "trip", name: "Lisbon", amount: 28000, goal: 90000 },
];

export function Basic() {
  return <MoneyPots class="w-full max-w-xs" pots={pots} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Basic />
    </div>
  );
}
