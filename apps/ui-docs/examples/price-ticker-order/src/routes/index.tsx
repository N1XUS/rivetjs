import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { PriceTicker } from "@rivetjs/ui/price-ticker";

export const head = { title: "PriceTicker: Prices on request" };

// #region demo
/** The day so far, as your API sends it: from the first price to the last one, with a swing of its own. Invented. */
const day = (from: number, to: number, swing: number, pace: number): number[] =>
  Array.from({ length: 24 }, (_, i) => from + ((to - from) * i) / 24 + swing * Math.sin(i * pace));

const COMPANIES = [
  { id: "fern", name: "Fern & Co", description: "Milan", open: 47.27, history: day(47.27, 48.2, 0.16, 1.3), prices: [48.12, 47.9] },
  { id: "kilo", name: "Kilo Grid", description: "Milan", open: 212.2, history: day(212.2, 212.6, 0.9, 0.9), prices: [212.85, 219.4] },
  { id: "moss", name: "Alder Moss", description: "Oslo", open: 16.37, history: day(16.37, 16.1, 0.05, 1.1), prices: [16.03, 16.61] },
];

export function Closing() {
  const round = signal(0);
  const items = () => COMPANIES.map(({ prices, ...company }) => ({ ...company, price: prices[round() % 2]! }));
  return (
    <Card class="w-full max-w-md gap-4 p-5">
      <PriceTicker currency="EUR" items={items()} label="What moved most" sort="move" />
      <Button fullWidth id="update" variant="tertiary" onPress={() => round.set(round() + 1)}>
        Get new prices
      </Button>
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Closing />
    </div>
  );
}
