import { signal } from "@rivetjs/reactivity";
import { CandleChart, type Candle } from "@rivetjs/ui/candle-chart";
import { Card } from "@rivetjs/ui/card";
import { PriceTicker, type PriceTickerItem } from "@rivetjs/ui/price-ticker";

export const head = { title: "PriceTicker: Rows that open" };

// #region demo
const items: PriceTickerItem[] = [
  { id: "fern", name: "Fern & Co", description: "Milan", price: 48.12, open: 47.27 },
  { id: "kilo", name: "Kilo Grid", description: "Milan", price: 212.85, open: 212.2 },
  { id: "moss", name: "Alder Moss", description: "Oslo", price: 16.03, open: 16.37 },
  { id: "nine", name: "Nine Harbours", description: "Lisbon", price: 93.4, open: 92.9 },
].map((item, row) => ({
  ...item,
  history: Array.from({ length: 24 }, (_, i) => item.open + ((item.price - item.open) * i) / 23 + Math.sin(i * 1.3 + row) * item.open * 0.003),
}));

/** Five hours that end at the price of now. */
const candles = (item: PriceTickerItem): Candle[] => {
  const at = (i: number) => item.price * (1 + (Math.sin(i / 11) - Math.sin(300 / 11)) * 0.01 + (Math.sin(i * 2.1) - Math.sin(300 * 2.1)) * 0.0012);
  return Array.from({ length: 300 }, (_, i) => {
    const [open, close] = [at(i), at(i + 1)];
    const wick = item.price * 0.0009;
    return { time: Date.UTC(2026, 11, 24, 9) + i * 60_000, open, close, high: Math.max(open, close) + wick, low: Math.min(open, close) - wick };
  });
};

export function Market() {
  const open = signal("fern");
  const item = () => items.find((one) => one.id === open())!;
  return (
    <Card class="w-full max-w-md gap-4 p-5">
      <CandleChart currency="EUR" data={candles(item())} height={260} label={`${item().name}, ${item().description}`} />
      <PriceTicker currency="EUR" items={items} label="Watchlist" onAction={(id) => open.set(id)} />
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Market />
    </div>
  );
}
