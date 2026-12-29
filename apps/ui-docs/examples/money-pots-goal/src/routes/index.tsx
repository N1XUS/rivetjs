import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Card } from "@rivetjs/ui/card";
import { MoneyPots } from "@rivetjs/ui/money-pots";
import { TextSwap } from "@rivetjs/ui/text-swap";
import { TransactionRow } from "@rivetjs/ui/transaction-row";

export const head = { title: "MoneyPots: With a list of moves" };

// #region demo
const names: Record<string, string> = { daily: "Everyday", gift: "Gift", moving: "Moving" };

export function Moves() {
  const pots = signal([
    { id: "daily", name: "Everyday", amount: 74000 },
    { id: "gift", name: "Gift", amount: 10000, goal: 12000 },
    { id: "moving", name: "Moving", amount: 38000, goal: 150000 },
  ]);
  const moves = signal<{ id: number; from: string; to: string; amount: number }[]>([
    { id: 1, from: "moving", to: "daily", amount: 6000 },
    { id: 0, from: "daily", to: "gift", amount: 5000 },
  ]);
  const move = (from: string, to: string, amount: number) => {
    pots.set(pots().map((pot) => ({ ...pot, amount: pot.amount + (pot.id === to ? amount : pot.id === from ? -amount : 0) })));
    moves.set([{ id: moves().length, from, to, amount }, ...moves()]);
  };
  const done = () => pots().find((pot) => pot.goal && pot.amount >= pot.goal);
  return (
    <Card class="w-full max-w-sm gap-4 p-5">
      <p class="text-lg font-semibold" data-testid="goal">
        <TextSwap>{done() ? `${done()!.name} is complete` : "€20 more for the gift"}</TextSwap>
      </p>
      <MoneyPots amounts={[2000]} currency="EUR" pots={pots()} onMove={move} />
      <TransactionRow.List class="min-h-54">
        <For each={moves().slice(0, 3)} by={(one) => one.id}>
          {(one) => (
            <TransactionRow
              isNew={one().id > 1}
              title={`${names[one().from]} to ${names[one().to]}`}
              description="Between your pots"
              amount={one().amount}
              currency="EUR"
              status="settled"
            />
          )}
        </For>
      </TransactionRow.List>
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Moves />
    </div>
  );
}
