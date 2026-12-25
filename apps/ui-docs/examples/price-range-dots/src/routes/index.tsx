import { Card } from "@rivetjs/ui/card";
import { PriceRange } from "@rivetjs/ui/price-range";

export const head = { title: "PriceRange: One dot, one product" };

// #region demo
// 34 lamps, each with its own price.
const PRICES = [
  1900, 2400, 2900, 2900, 3400, 3900, 3900, 3900, 4400, 4900, 4900, 4900, 4900, 5400, 5900, 5900, 5900, 6400, 6900, 6900, 7400, 7900, 7900, 8900, 8900, 9900,
  9900, 10900, 11900, 12900, 12900, 14900, 16900, 18900,
];

export function Dots() {
  return (
    <Card class="w-full max-w-md gap-5">
      <PriceRange values={PRICES} max={20000} step={1000} currency="EUR" defaultValue={[3000, 10000]} form="dots" class="[--price-range-height:128px]">
        <PriceRange.Fields />
        <PriceRange.Graph />
        <PriceRange.Action />
      </PriceRange>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Dots />
    </div>
  );
}
