import { signal } from "@rivetjs/reactivity";
import { Card } from "@rivetjs/ui/card";
import { NumberStepper } from "@rivetjs/ui/number-stepper";
import { OrderBook, type BookLevel } from "@rivetjs/ui/order-book";

export const head = { title: "OrderBook: Marks the order of a form" };

// #region demo
const side = (from: number, by: number): BookLevel[] =>
  Array.from({ length: 24 }, (_, i) => ({ price: Math.round((from + i * by) * 100) / 100, amount: 30 + ((i * 37 + 11) % 13) * 10 }));

export function BuyForm() {
  const amount = signal(200);
  return (
    <Card class="w-full max-w-sm gap-4 p-5">
      <OrderBook
        asks={side(101.24, 0.02)}
        bids={side(101.22, -0.02)}
        currency="EUR"
        label="Fern & Co"
        order={{ side: "buy", amount: amount() }}
        onPick={(order) => order.side === "buy" && amount.set(order.amount)}
      />
      <div class="flex items-center justify-between">
        <span class="font-medium">Shares to buy</span>
        <NumberStepper aria-label="Shares to buy" maxValue={800} minValue={0} step={10} value={amount} />
      </div>
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <BuyForm />
    </div>
  );
}
