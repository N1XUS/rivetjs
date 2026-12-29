import { OrderBook, type BookLevel } from "@rivetjs/ui/order-book";

export const head = { title: "OrderBook: Small amounts" };

// #region demo
const asks: BookLevel[] = [0.00042, 0.1, 0.0365, 0.2841].map((amount, i) => ({ price: 91240 + i * 10, amount }));
const bids: BookLevel[] = [0.05, 0.0121, 0.19, 0.0874].map((amount, i) => ({ price: 91230 - i * 10, amount }));

export function Coins() {
  return <OrderBook defaultPaused class="max-w-sm" amountDigits={5} asks={asks} bids={bids} currency="EUR" digits={0} label="Bitcoin" levels={4} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Coins />
    </div>
  );
}
