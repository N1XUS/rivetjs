import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { SplitBill, type SplitBillValue } from "@rivetjs/ui/split-bill";
import { TransactionRow } from "@rivetjs/ui/transaction-row";

import dinner from "../assets/cherries.jpg?image";
import leo from "../assets/avatar-person-3.jpg?image";
import mia from "../assets/avatar-person-1.jpg?image";
import noor from "../assets/avatar-person-4.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import shoes from "../assets/shop-runner.jpg?image";

export const head = { title: "TransactionRow: Split the bill in its receipt" };

// #region demo
const people = [
  { id: "you", name: "You", image: leo.src },
  { id: "mia", name: "Mia", image: mia.src },
  { id: "noor", name: "Noor", image: noor.src },
];

export function SplitInReceipt() {
  const isOpen = signal(true);
  const parts = signal<SplitBillValue>({ you: 2880, mia: 2880, noor: 2880 });
  const asked = signal<{ id: string; name: string; image: string; amount: number }[]>([]);
  const ask = () => {
    asked.set(people.filter((person) => person.id !== "you" && parts()[person.id]).map((person) => ({ ...person, amount: parts()[person.id]! })));
    isOpen.set(false);
  };
  return (
    <TransactionRow.List class="w-full max-w-sm">
      <For each={asked()} by={(person) => person.id}>
        {(person) => <TransactionRow isNew title={person().name} description="Asked just now" amount={person().amount} currency="EUR" image={person().image} />}
      </For>
      <TransactionRow title="Ombra" description="Yesterday, 21:40" amount={-8640} currency="EUR" image={dinner.src} isOpen={isOpen}>
        <SplitBill class="pt-2" label="Split it" people={people} total={8640} currency="EUR" value={parts}>
          <SplitBill.Head />
          <SplitBill.Bar />
          <SplitBill.People />
          <SplitBill.Footer>
            <SplitBill.EvenButton />
            <Button id="ask" onPress={ask}>
              Ask for it
            </Button>
          </SplitBill.Footer>
        </SplitBill>
      </TransactionRow>
      <TransactionRow title="Green Corner" description="Yesterday, 18:05" amount={-1265} currency="EUR" image={oranges.src}>
        <TransactionRow.Detail label="Oranges, 2 kg">€5.80</TransactionRow.Detail>
        <TransactionRow.Detail label="Bread, eggs">€6.85</TransactionRow.Detail>
      </TransactionRow>
      <TransactionRow title="Ombra Running" description="Tuesday, 12:30" amount={-11990} currency="EUR" image={shoes.src}>
        <TransactionRow.Detail label="Trail shoes, 43">€119.90</TransactionRow.Detail>
      </TransactionRow>
    </TransactionRow.List>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4">
      <SplitInReceipt />
    </div>
  );
}
