import { signal } from "@rivetjs/reactivity";
import { Card } from "@rivetjs/ui/card";
import { SplitBill } from "@rivetjs/ui/split-bill";
import { ToggleButton } from "@rivetjs/ui/toggle-button";

import kai from "../assets/avatar-person-5.jpg?image";
import leo from "../assets/avatar-person-3.jpg?image";
import mia from "../assets/avatar-person-1.jpg?image";
import noor from "../assets/avatar-person-4.jpg?image";

export const head = { title: "SplitBill: Dinner with a tip" };

// #region demo
const people = [
  { id: "you", name: "You", image: leo.src },
  { id: "mia", name: "Mia", image: mia.src },
  { id: "noor", name: "Noor", image: noor.src },
  { id: "kai", name: "Kai", image: kai.src },
];

export function Dinner() {
  const hasTip = signal(false);
  return (
    <Card class="w-full max-w-sm">
      <Card.Content>
        <SplitBill label="Dinner at Ombra" people={people} total={hasTip() ? 9504 : 8640} currency="EUR" locale="en-IE">
          <SplitBill.Head />
          <SplitBill.Bar />
          <SplitBill.People />
          <SplitBill.Footer>
            <SplitBill.EvenButton />
            <ToggleButton isSelected={hasTip}>Add 10% tip</ToggleButton>
          </SplitBill.Footer>
        </SplitBill>
      </Card.Content>
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Dinner />
    </div>
  );
}
