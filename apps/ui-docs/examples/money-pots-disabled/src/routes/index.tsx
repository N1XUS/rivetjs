import { MoneyPots } from "@rivetjs/ui/money-pots";

export const head = { title: "MoneyPots: Disabled" };

// #region demo
const pots = [
  { id: "daily", name: "Everyday", amount: 74000 },
  { id: "trip", name: "Lisbon", amount: 28000, goal: 90000 },
];

export function Disabled() {
  return (
    <div class="flex w-full max-w-xs flex-col gap-8">
      <MoneyPots id="all" isDisabled pots={pots} />
      <MoneyPots id="one" amounts={[5000]} pots={[...pots, { id: "deposit", name: "Deposit", amount: 150000 }]}>
        <MoneyPots.Hint>The deposit is locked until June</MoneyPots.Hint>
        <MoneyPots.Pots>{(pot) => <MoneyPots.Pot class="disabled:opacity-50" pot={pot()} disabled={pot().id === "deposit"} />}</MoneyPots.Pots>
      </MoneyPots>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Disabled />
    </div>
  );
}
