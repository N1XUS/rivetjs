import { signal } from "@rivetjs/reactivity";
import { Card } from "@rivetjs/ui/card";
import { Button } from "@rivetjs/ui/button";
import { PriceTicker, type PriceTickerItem } from "@rivetjs/ui/price-ticker";
import { Switch } from "@rivetjs/ui/switch";

export const head = { title: "PriceTicker: Controlled" };

// #region demo
const LIST: PriceTickerItem[] = [
  { id: "fern", name: "Fern & Co", description: "Milan", price: 48.12, open: 47.27, history: [47.3, 47.1, 47.6, 47.9, 47.8] },
  { id: "kilo", name: "Kilo Grid", description: "Milan", price: 212.85, open: 212.2, history: [212.2, 213.4, 213.1, 212.5] },
  { id: "moss", name: "Alder Moss", description: "Oslo", price: 16.03, open: 16.37, history: [16.4, 16.3, 16.35, 16.1] },
];

export function Controlled() {
  const items = signal<PriceTickerItem[]>(LIST);
  const isPaused = signal(false);
  const next = () => items.set(items().map((item) => (item.id === "moss" ? { ...item, price: item.price === 16.03 ? 17.2 : 16.03 } : item)));
  return (
    <Card class="w-full max-w-sm gap-4 p-5">
      <PriceTicker currency="EUR" isPaused={isPaused} items={items()}>
        <PriceTicker.List />
      </PriceTicker>
      <div class="flex items-center justify-between">
        <Switch isSelected={isPaused}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            Hold prices
          </Switch.Content>
        </Switch>
        <Button id="next" size="sm" variant="secondary" onPress={next}>
          New price for Moss
        </Button>
      </div>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Controlled />
    </div>
  );
}
