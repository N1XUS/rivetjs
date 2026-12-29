import { formatMoney } from "@rivetjs/cdk/money";
import { computed, signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Card } from "@rivetjs/ui/card";
import { PriceRange } from "@rivetjs/ui/price-range";
import type { PriceRangeValue } from "@rivetjs/ui/price-range";

import beanie from "../../../_assets/shop-beanie.jpg";
import lamp from "../../../_assets/shop-lamp.jpg";
import mug from "../../../_assets/shop-mug.jpg";
import runner from "../../../_assets/shop-runner.jpg";
import shirt from "../../../_assets/shop-shirt.jpg";
import tote from "../../../_assets/shop-tote.jpg";

export const head = { title: "PriceRange: A filter over a shop" };

// #region demo
const KINDS = [
  { name: "Mug", picture: mug, prices: [900, 1200, 1400, 1600, 1800, 1850, 2400, 2900] },
  { name: "Beanie", picture: beanie, prices: [1500, 1800, 1950, 2200, 3000, 3400, 3900] },
  { name: "Tote", picture: tote, prices: [1200, 1900, 2500, 2800, 3500, 4200, 5900] },
  { name: "Shirt", picture: shirt, prices: [2900, 3200, 3500, 3900, 4500, 5400, 6500] },
  { name: "Lamp", picture: lamp, prices: [4900, 6900, 8900, 11900, 14900] },
  { name: "Runner", picture: runner, prices: [6900, 7900, 8900, 9900, 12900, 24000] },
];
const PRODUCTS = KINDS.flatMap(({ name, picture, prices }) =>
  prices.map((price, i) => ({ id: `${name}-${i}`, name: `${name} No. ${i + 1}`, picture, price })),
).sort((a, b) => a.price - b.price);
const PRICES = PRODUCTS.map((product) => product.price);

export function Shop() {
  // Changes when the finger lifts, so the list is not built again with every step.
  const range = signal<PriceRangeValue>([null, null]);
  const found = computed(() => {
    const [from, to] = range();
    return PRODUCTS.filter(({ price }) => price >= (from ?? 0) && price <= (to ?? Infinity));
  });
  return (
    <Card class="w-full max-w-md gap-5">
      <PriceRange values={PRICES} max={15000} currency="EUR" onChangeEnd={(value) => range.set(value)}>
        <PriceRange.Fields />
        <PriceRange.Graph />
        <PriceRange.Action onPress={() => document.getElementById("found")?.scrollIntoView({ behavior: "smooth" })} />
      </PriceRange>
      <h2 id="found" class="text-sm text-muted">
        {found().length} products, the cheapest first
      </h2>
      <ul class="grid grid-cols-3 gap-x-3 gap-y-4">
        <For each={found().slice(0, 6)} by={(product) => product.id}>
          {(product) => (
            <li class="min-w-0 text-sm">
              <img src={product().picture} alt="" width={120} height={120} class="mb-2 aspect-square w-full rounded-xl object-cover" />
              <p class="truncate font-medium">{product().name}</p>
              <p class="text-muted tabular-nums">{formatMoney(product().price, { currency: "EUR", trimZeros: true })}</p>
            </li>
          )}
        </For>
      </ul>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4">
      <Shop />
    </div>
  );
}
