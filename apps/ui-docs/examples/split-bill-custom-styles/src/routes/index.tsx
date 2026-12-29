import { SplitBill } from "@rivetjs/ui/split-bill";

export const head = { title: "SplitBill: Tailwind CSS" };

// #region demo
const people = [
  { id: "ada", name: "Ada", color: "var(--success)" },
  { id: "mia", name: "Mia", color: "var(--warning)" },
];

export function CustomStyles() {
  return (
    <SplitBill class="max-w-sm [--split-bill-height:56px] [--split-bill-radius:28px]" label="Flowers" people={people} total={6000} step={100}>
      <SplitBill.Head class="text-muted" />
      <SplitBill.Bar />
      <SplitBill.People>{(person) => <SplitBill.Person class="rounded-none border-b border-separator" person={person()} />}</SplitBill.People>
      <SplitBill.Footer class="justify-end">
        <SplitBill.EvenButton class="rounded-lg">Half and half</SplitBill.EvenButton>
      </SplitBill.Footer>
    </SplitBill>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
