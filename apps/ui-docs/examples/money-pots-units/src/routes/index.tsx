import { MoneyPots } from "@rivetjs/ui/money-pots";

export const head = { title: "MoneyPots: Another unit" };

// #region demo
const pots = [
  { id: "work", name: "Work", amount: 32 },
  { id: "free", name: "Garden", amount: 10, goal: 16 },
];

export function Hours() {
  return <MoneyPots class="w-full max-w-xs" amounts={[1, 4, 8]} formatAmount={(hours) => `${hours} h`} pots={pots} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Hours />
    </div>
  );
}
