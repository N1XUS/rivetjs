import { OrderBook, type BookLevel } from "@rivetjs/ui/order-book";

export const head = { title: "OrderBook: Around a price" };

// #region demo
const side = (from: number, by: number): BookLevel[] => [160, 45, 90, 30, 120, 75].map((amount, i) => ({ price: from + by * i, amount }));
const asks = side(101.24, 0.02);
const bids = side(101.22, -0.02);

export function Shares() {
  return <OrderBook class="max-w-sm" asks={asks} bids={bids} currency="EUR" label="Fern & Co" />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Shares />
    </div>
  );
}
