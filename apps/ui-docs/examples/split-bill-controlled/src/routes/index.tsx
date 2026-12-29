import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { SplitBill, type SplitBillValue } from "@rivetjs/ui/split-bill";

export const head = { title: "SplitBill: Controlled" };

// #region demo
const people = [
  { id: "you", name: "You" },
  { id: "mia", name: "Mia" },
  { id: "noor", name: "Noor" },
];

export function Tickets() {
  const parts = signal<SplitBillValue>({ you: 3000, mia: 1500, noor: 1500 });
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <SplitBill label="Tickets" people={people} total={6000} value={parts} />
      <div class="flex items-center gap-2">
        <Button id="treat" size="sm" variant="secondary" onPress={() => parts.set({ you: 6000 })}>
          My treat
        </Button>
        <Button size="sm" variant="secondary" onPress={() => parts.set({ mia: 3000, noor: 3000 })}>
          Not mine
        </Button>
        <span id="owed" class="ms-auto text-sm tabular-nums">
          You pay ${((parts().you ?? 0) / 100).toFixed(2)}
        </span>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Tickets />
    </div>
  );
}
