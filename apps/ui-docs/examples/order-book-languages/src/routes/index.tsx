import { OrderBook, type BookLevel } from "@rivetjs/ui/order-book";

export const head = { title: "OrderBook: Another language" };

// #region demo
const side = (from: number, by: number): BookLevel[] => [160, 45, 90, 30, 120, 75].map((amount, i) => ({ price: from + by * i, amount }));
const asks = side(101.24, 0.02);
const bids = side(101.22, -0.02);

export function Aktien() {
  return (
    <OrderBook
      class="max-w-sm"
      asks={asks}
      bids={bids}
      currency="EUR"
      formatAmount={(amount) => `${amount.toLocaleString("de-DE")} St.`}
      label="Fern & Co"
      labels={{
        book: "Orderbuch",
        price: "Preis",
        amount: "Menge",
        depth: "Tiefe einer Order",
        gap: (gap) => `Spanne ${gap}`,
        buy: (amount, cost) => `${amount} kosten ${cost}`,
        sell: (amount, cost) => `${amount} bringen ${cost}`,
        pause: "Anhalten",
      }}
      locale="de-DE"
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Aktien />
    </div>
  );
}
