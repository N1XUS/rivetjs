import { Card } from "@rivetjs/ui/card";
import { PriceTicker, usePriceTicker } from "@rivetjs/ui/price-ticker";

export const head = { title: "PriceTicker: Custom layout" };

// #region demo
const items = [
  { id: "fern", name: "Fern & Co", description: "Milan", price: 48.12, open: 47.27, history: [47.3, 47.1, 47.6, 47.9, 47.8] },
  { id: "kilo", name: "Kilo Grid", description: "Milan", price: 212.85, open: 212.2, history: [212.2, 213.4, 213.1, 212.5] },
  { id: "moss", name: "Alder Moss", description: "Oslo", price: 16.03, open: 16.37, history: [16.4, 16.3, 16.35, 16.1] },
];

function Best() {
  const { order, isPaused } = usePriceTicker();
  const name = () => items.find(({ id }) => id === order()[0])?.name;
  return (
    <span class="text-sm text-muted" id="best">
      {isPaused() ? "On hold. " : ""}
      {`Best today: ${name()}`}
    </span>
  );
}

export function CustomLayout() {
  return (
    <Card class="w-full max-w-sm p-5">
      <PriceTicker currency="EUR" items={items} sort="move">
        <PriceTicker.List />
        <PriceTicker.Head>
          <Best />
          <PriceTicker.PauseButton class="w-auto px-4 text-sm">{({ isPaused }) => (isPaused() ? "Go on" : "Hold")}</PriceTicker.PauseButton>
        </PriceTicker.Head>
      </PriceTicker>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomLayout />
    </div>
  );
}
