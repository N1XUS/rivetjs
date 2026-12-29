import { SplitBill } from "@rivetjs/ui/split-bill";

export const head = { title: "SplitBill: Disabled" };

// #region demo
const people = [
  { id: "you", name: "You" },
  { id: "mia", name: "Mia" },
  { id: "noor", name: "Noor" },
];

export function Paid() {
  return (
    <SplitBill
      class="max-w-sm"
      label="Paid on Friday"
      people={people}
      total={8000}
      currency="EUR"
      defaultValue={{ you: 2500, mia: 3250, noor: 2250 }}
      isDisabled
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Paid />
    </div>
  );
}
