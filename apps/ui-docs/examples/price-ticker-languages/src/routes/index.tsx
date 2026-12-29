import { Card } from "@rivetjs/ui/card";
import { PriceTicker } from "@rivetjs/ui/price-ticker";

export const head = { title: "PriceTicker: Languages" };

// #region demo
const items = [
  { id: "usd", name: "USD", description: "US-Dollar", price: 1.0834, open: 1.0812, history: [1.081, 1.0822, 1.0818, 1.083] },
  { id: "chf", name: "CHF", description: "Schweizer Franken", price: 0.9357, open: 0.9371, history: [0.9371, 0.9366, 0.9369, 0.936] },
  { id: "nok", name: "NOK", description: "Norwegische Krone", price: 11.7625, open: 11.7031, history: [11.7, 11.72, 11.71, 11.75] },
];

export function Languages() {
  return (
    <Card class="w-full max-w-sm p-5">
      <PriceTicker digits={4} items={items} label="Für 1 €" labels={{ list: "Kurse", pause: "Anhalten" }} locale="de-DE" />
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Languages />
    </div>
  );
}
