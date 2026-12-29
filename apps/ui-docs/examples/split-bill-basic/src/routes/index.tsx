import { SplitBill } from "@rivetjs/ui/split-bill";

export const head = { title: "SplitBill: Usage" };

// #region demo
const people = [
  { id: "you", name: "You" },
  { id: "mia", name: "Mia" },
  { id: "noor", name: "Noor" },
];

export function Lunch() {
  return <SplitBill class="max-w-sm" label="Lunch" people={people} total={6000} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Lunch />
    </div>
  );
}
