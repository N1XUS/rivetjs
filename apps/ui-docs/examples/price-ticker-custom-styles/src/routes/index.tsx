import { Card } from "@rivetjs/ui/card";
import { PriceTicker } from "@rivetjs/ui/price-ticker";

export const head = { title: "PriceTicker: Tailwind CSS" };

// #region demo
const items = [
  { id: "fern", name: "Fern & Co", description: "Milan", price: 48.12, open: 47.27, history: [47.3, 47.1, 47.6, 47.9, 47.8] },
  { id: "kilo", name: "Kilo Grid", description: "Milan", price: 212.85, open: 212.2, history: [212.2, 213.4, 213.1, 212.5] },
  { id: "moss", name: "Alder Moss", description: "Oslo", price: 16.03, open: 16.37, history: [16.4, 16.3, 16.35, 16.1] },
];

export function CustomStyles() {
  return (
    <Card class="w-full max-w-sm p-5">
      <PriceTicker class="[--price-ticker-down:var(--warning)] [--price-ticker-row:60px] [--price-ticker-up:var(--accent)]" currency="EUR" items={items}>
        <PriceTicker.List>
          {(item) => (
            <PriceTicker.Row class="rounded-none border-b border-separator last:border-b-0" item={item()}>
              <PriceTicker.RowName class="font-normal" />
              <PriceTicker.RowLine />
              <PriceTicker.RowNumbers>
                <PriceTicker.RowPrice class="font-mono text-sm" />
                <PriceTicker.RowChange class="text-xs" icon={null} />
              </PriceTicker.RowNumbers>
            </PriceTicker.Row>
          )}
        </PriceTicker.List>
      </PriceTicker>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
