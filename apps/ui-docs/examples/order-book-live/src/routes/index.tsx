import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { OrderBook, type BookLevel } from "@rivetjs/ui/order-book";

export const head = { title: "OrderBook: An order that eats" };

// #region demo
const side = (from: number, by: number): BookLevel[] =>
  Array.from({ length: 24 }, (_, i) => ({ price: Math.round((from + i * by) * 100) / 100, amount: 30 + ((i * 37 + 11) % 13) * 12 }));

export function Trade() {
  const asks = signal(side(101.24, 0.02));
  const bids = signal(side(101.22, -0.02));
  const isBusy = signal(false);
  /** Takes the best levels until the order is full, a little at a time, as a market does. */
  const take = (levels: typeof asks, amount: number) => {
    isBusy.set(true);
    const timer = setInterval(() => {
      const [best, ...rest] = levels();
      const part = Math.min(amount, best!.amount, 60);
      amount -= part;
      levels.set(part === best!.amount ? rest : [{ ...best!, amount: best!.amount - part }, ...rest]);
      if (amount > 0) return;
      clearInterval(timer);
      isBusy.set(false);
    }, 180);
  };
  return (
    <Card class="w-full max-w-sm gap-4 p-5">
      <OrderBook asks={asks()} bids={bids()} currency="EUR" label="Fern & Co" />
      <div class="flex gap-2">
        <Button class="flex-1" id="buy" isDisabled={isBusy()} variant="tertiary" onPress={() => take(asks, 300)}>
          Buy 300
        </Button>
        <Button class="flex-1" id="sell" isDisabled={isBusy()} variant="tertiary" onPress={() => take(bids, 300)}>
          Sell 300
        </Button>
      </div>
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Trade />
    </div>
  );
}
