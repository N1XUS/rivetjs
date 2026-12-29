import { computed, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";
import { SplitBill, type SplitBillValue } from "@rivetjs/ui/split-bill";

export const head = { title: "SplitBill: Ask for the money" };

// #region demo
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" });
const people = [
  { id: "me", name: "Me" },
  { id: "ines", name: "Ines" },
  { id: "tom", name: "Tom" },
];
const equal = { me: 4900, ines: 4900, tom: 4900 };
/** Seven nights together: three for me, two each for Ines and Tom. */
const byNights = { me: 6300, ines: 4200, tom: 4200 };

export function Cabin() {
  const parts = signal<SplitBillValue>(equal);
  const owed = computed(() => (parts().ines ?? 0) + (parts().tom ?? 0));
  return (
    <div class="flex w-full max-w-sm flex-col gap-6">
      <SplitBill label="Cabin by the lake" people={people} total={14700} currency="EUR" value={parts} step={50}>
        <SplitBill.Head />
        <SplitBill.Bar />
        <SplitBill.People />
        <SplitBill.Footer>
          <SplitBill.EvenButton />
          <Button id="nights" variant="tertiary" onPress={() => parts.set(byNights)}>
            By nights
          </Button>
        </SplitBill.Footer>
      </SplitBill>
      <SlideToConfirm
        label={`Slide to ask for ${money.format(owed() / 100)}`}
        labels={{ action: "Ask", done: "Asked" }}
        onConfirm={() => new Promise((resolve) => setTimeout(resolve, 700))}
      />
    </div>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Cabin />
    </div>
  );
}
