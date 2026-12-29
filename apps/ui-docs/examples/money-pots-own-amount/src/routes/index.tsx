import { signal } from "@rivetjs/reactivity";
import { MoneyPots } from "@rivetjs/ui/money-pots";
import { NativeSelect } from "@rivetjs/ui/native-select";

export const head = { title: "MoneyPots: Own amount" };

// #region demo
const pots = [
  { id: "daily", name: "Everyday", amount: 74000 },
  { id: "trip", name: "Lisbon", amount: 28000, goal: 90000 },
];

export function OwnAmount() {
  const amount = signal(5000);
  return (
    <MoneyPots class="w-full max-w-xs" amount={amount} pots={pots}>
      <MoneyPots.Hint />
      <MoneyPots.Pots />
      <NativeSelect class="mx-auto w-40" aria-label="Size of a drop" value={String(amount())} onChange={(value) => amount.set(Number(value))}>
        <NativeSelect.Trigger>
          <NativeSelect.Option value="1000">$10</NativeSelect.Option>
          <NativeSelect.Option value="5000">$50</NativeSelect.Option>
          <NativeSelect.Option value="20000">$200</NativeSelect.Option>
        </NativeSelect.Trigger>
      </NativeSelect>
    </MoneyPots>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <OwnAmount />
    </div>
  );
}
