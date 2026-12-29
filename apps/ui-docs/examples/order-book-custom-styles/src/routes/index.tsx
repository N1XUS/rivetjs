import { OrderBook, type BookLevel } from "@rivetjs/ui/order-book";

export const head = { title: "OrderBook: Tailwind CSS" };

// #region demo
const side = (from: number, by: number): BookLevel[] => [160, 45, 90, 30, 120, 75].map((amount, i) => ({ price: from + by * i, amount }));
const asks = side(101.24, 0.02);
const bids = side(101.22, -0.02);

export function CustomStyles() {
  return (
    <OrderBook
      class="max-w-sm [--order-book-down:var(--muted)] [--order-book-up:var(--accent)]"
      asks={asks}
      bids={bids}
      label="Fern & Co"
      levels={4}
      middleHeight={64}
      rowHeight={34}
    >
      <OrderBook.Head class="border-b border-separator pb-2" />
      <OrderBook.Ladder class="font-mono" />
    </OrderBook>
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
