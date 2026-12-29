import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { SplitBill } from "@rivetjs/ui/split-bill";

export const head = { title: "SplitBill: Guests" };

// #region demo
const friends = [
  { id: "you", name: "You" },
  { id: "mia", name: "Mia" },
  { id: "kai", name: "Kai" },
  { id: "ines", name: "Ines" },
  { id: "tom", name: "Tom" },
];

export function Taxi() {
  const count = signal(2);
  return (
    <SplitBill class="max-w-sm" label="Taxi" people={friends.slice(0, count())} total={6000}>
      <SplitBill.Head />
      <SplitBill.Bar />
      <SplitBill.People />
      <SplitBill.Footer>
        <Button id="add" variant="tertiary" isDisabled={count() === friends.length} onPress={() => count.set(count() + 1)}>
          Add a guest
        </Button>
        <Button id="remove" variant="tertiary" isDisabled={count() === 1} onPress={() => count.set(count() - 1)}>
          Remove the last
        </Button>
      </SplitBill.Footer>
    </SplitBill>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Taxi />
    </div>
  );
}
