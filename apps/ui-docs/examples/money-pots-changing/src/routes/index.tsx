import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { MoneyPots } from "@rivetjs/ui/money-pots";
import type { MoneyPot } from "@rivetjs/ui/money-pots";
import { Plus } from "lucide";

export const head = { title: "MoneyPots: Pots that come and go" };

// #region demo
const NEXT: MoneyPot[] = [
  { id: "bike", name: "Bike", amount: 0, goal: 60000 },
  { id: "gift", name: "Gift", amount: 0, goal: 10000 },
];

export function Changing() {
  const pots = signal<MoneyPot[]>([
    { id: "daily", name: "Everyday", amount: 74000 },
    { id: "trip", name: "Lisbon", amount: 28000, goal: 90000 },
  ]);
  const next = () => NEXT.find((pot) => !pots().some(({ id }) => id === pot.id));
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-4">
      <MoneyPots class="w-full" amounts={[5000]} pots={pots()} />
      <Button id="add" size="sm" variant="secondary" isDisabled={!next()} onPress={() => pots.set([...pots(), next()!])}>
        <Icon icon={Plus} />
        New pot
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Changing />
    </div>
  );
}
