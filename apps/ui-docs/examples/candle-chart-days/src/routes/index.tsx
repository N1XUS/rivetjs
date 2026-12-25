import { CandleChart, type Candle } from "@rivetjs/ui/candle-chart";
import { Card } from "@rivetjs/ui/card";

export const head = { title: "CandleChart: A year of days" };

// #region demo
const DAY = 86_400_000;

function year(): Candle[] {
  let price = 212;
  let seed = 41;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 358 }, (_, i) => {
    const open = price;
    price += (next() - 0.47) * 6;
    return { time: Date.UTC(2026, 0, 1) + i * DAY, open, close: price, high: Math.max(open, price) + next() * 2, low: Math.min(open, price) - next() * 2 };
  });
}
const data = year();

export function Year() {
  return (
    <Card class="w-full max-w-2xl p-5">
      <CandleChart currency="EUR" data={data} height={300} label="Kilo Grid, Milan" />
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Year />
    </div>
  );
}
