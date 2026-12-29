import { Card } from "@rivetjs/ui/card";
import { PriceTicker } from "@rivetjs/ui/price-ticker";

export const head = { title: "PriceTicker: Links" };

// #region demo
const items = [
  { id: "fern", name: "Fern & Co", description: "Milan", price: 48.12, open: 47.27, href: "#fern" },
  { id: "kilo", name: "Kilo Grid", description: "Milan", price: 212.85, open: 212.2, href: "#kilo" },
  { id: "moss", name: "Alder Moss", description: "Oslo", price: 16.03, open: 16.37, href: "#moss" },
];

export function Links() {
  return (
    <Card class="w-full max-w-sm p-5">
      <PriceTicker currency="EUR" items={items}>
        <PriceTicker.List />
      </PriceTicker>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Links />
    </div>
  );
}
