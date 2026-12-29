import { batch, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { MoneyPots } from "@rivetjs/ui/money-pots";
import type { MoneyPot } from "@rivetjs/ui/money-pots";

export const head = { title: "MoneyPots: Controlled" };

// #region demo
export function Controlled() {
  const pots = signal<MoneyPot[]>([
    { id: "daily", name: "Everyday", amount: 74000 },
    { id: "trip", name: "Lisbon", amount: 28000, goal: 90000 },
  ]);
  const add = (id: string, amount: number) => pots.set(pots().map((pot) => (pot.id === id ? { ...pot, amount: pot.amount + amount } : pot)));
  const move = (from: string, to: string, amount: number) =>
    batch(() => {
      add(from, -amount);
      add(to, amount);
    });
  const sum = () => pots().reduce((all, pot) => all + pot.amount, 0) / 100;
  return (
    <div class="flex w-full max-w-xs flex-col gap-4">
      <MoneyPots pots={pots()} onMove={move} />
      <div class="flex items-center justify-between">
        <Button id="pay" size="sm" variant="secondary" onPress={() => add("daily", 30000)}>
          Pay day
        </Button>
        <span class="text-sm tabular-nums">
          Together <b id="sum">{`$${sum().toLocaleString("en-US")}`}</b>
        </span>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Controlled />
    </div>
  );
}
