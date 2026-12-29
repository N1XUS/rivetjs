import { Card } from "@rivetjs/ui/card";
import { PriceTicker } from "@rivetjs/ui/price-ticker";

export const head = { title: "PriceTicker" };

// #region demo
const items = [
  { id: "fern", name: "Fern & Co", description: "Milan", price: 48.12, open: 47.27, history: [47.3, 47.1, 47.6, 47.9, 47.8] },
  { id: "kilo", name: "Kilo Grid", description: "Milan", price: 212.85, open: 212.2, history: [212.2, 213.4, 213.1, 212.5] },
  { id: "moss", name: "Alder Moss", description: "Oslo", price: 16.03, open: 16.37, history: [16.4, 16.3, 16.35, 16.1] },
];

export function Basic() {
  return (
    <Card class="w-full max-w-sm p-5">
      <PriceTicker currency="EUR" items={items} label="Watchlist" />
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Basic />
    </div>
  );
}
