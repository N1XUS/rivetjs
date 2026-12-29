import { MoneyPots } from "@rivetjs/ui/money-pots";

export const head = { title: "MoneyPots: Tailwind CSS" };

// #region demo
const pots = [
  { id: "daily", name: "Everyday", amount: 74000, color: "var(--success)" },
  { id: "trip", name: "Lisbon", amount: 28000, goal: 90000, color: "var(--warning)" },
];

export function CustomStyles() {
  return (
    <MoneyPots class="w-full max-w-xs [--money-pots-height:120px]" pots={pots}>
      <MoneyPots.Hint class="text-start" />
      <MoneyPots.Pots>
        {(pot) => (
          <MoneyPots.Pot pot={pot()}>
            <MoneyPots.Tank class="rounded-lg" />
            <MoneyPots.PotName class="text-muted" />
            <MoneyPots.PotAmount class="font-mono" />
          </MoneyPots.Pot>
        )}
      </MoneyPots.Pots>
      <MoneyPots.Drops>{(amount) => <MoneyPots.Drop class="rounded-lg" amount={amount()} />}</MoneyPots.Drops>
    </MoneyPots>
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
