import { formatMoney } from "@rivetjs/cdk/money";
import { signal } from "@rivetjs/reactivity";
import { Card } from "@rivetjs/ui/card";
import { OrderBook, type BookLevel, type BookOrder } from "@rivetjs/ui/order-book";

export const head = { title: "OrderBook: Read it outside" };

// #region demo
const side = (from: number, by: number): BookLevel[] => [160, 45, 90, 30, 120, 75].map((amount, i) => ({ price: from + by * i, amount }));
const asks = side(101.24, 0.02);
const bids = side(101.22, -0.02);

export function Reading() {
  const order = signal<BookOrder | null>(null);
  const each = () => {
    const now = order();
    return now ? `${formatMoney(Math.round((now.cost / now.amount) * 100), { currency: "EUR" })} each, ${now.levels} deep` : "Slide over the levels";
  };
  return (
    <Card class="w-full max-w-sm gap-4 p-5">
      <OrderBook asks={asks} bids={bids} currency="EUR" label="Fern & Co" onOrderChange={(next) => order.set(next)} />
      <p id="reading" class="rounded-2xl bg-default px-4 py-3 text-sm font-medium tabular-nums">
        {each()}
      </p>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Reading />
    </div>
  );
}
