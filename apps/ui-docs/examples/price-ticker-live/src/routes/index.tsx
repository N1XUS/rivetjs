import { onCleanup, signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { Card } from "@rivetjs/ui/card";
import { PriceTicker, type PriceTickerItem } from "@rivetjs/ui/price-ticker";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "PriceTicker: Live prices" };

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

export function Watchlist() {
  const prices = signal(items);
  const sort = signal("move");
  let timer: ReturnType<typeof setInterval> | undefined;
  clientEffect(
    () => {
      // Your socket is here. Set prices as often as they come.
      let i = 0;
      timer = setInterval(() => {
        const { id } = items[++i % items.length]!;
        prices.set(prices().map((item) => (item.id === id ? { ...item, price: item.price * (1 + Math.sin(i * 2.4) * 0.006) } : item)));
      }, 400);
    },
    { when: "visible" },
  );
  onCleanup(() => clearInterval(timer));
  return (
    <Card class="w-full max-w-sm gap-3 p-5">
      <PriceTicker currency="EUR" items={prices()} label="Watchlist" sort={sort() as "move" | "name"} />
      <Segment aria-label="Order" selectedKey={sort}>
        <Segment.Item id="move">By move</Segment.Item>
        <Segment.Item id="name">By name</Segment.Item>
      </Segment>
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Watchlist />
    </div>
  );
}
