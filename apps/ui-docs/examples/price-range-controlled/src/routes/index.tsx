import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { PriceRange, type PriceRangeValue } from "@rivetjs/ui/price-range";

export const head = { title: "PriceRange: Controlled" };

// #region demo
// 24 pairs of shoes, in cents.
const PRICES = [
  2900, 3500, 3900, 4900, 4900, 5500, 5900, 6500, 6900, 6900, 7500, 7900, 7900, 8500, 8900, 9500, 9900, 10900, 11900, 12900, 14900, 15900, 18900, 24900,
];

export function Presets() {
  const range = signal<PriceRangeValue>([null, 5000]);
  return (
    <div class="grid w-full max-w-md gap-5">
      <PriceRange currency="EUR" max={20000} value={range} values={PRICES} />
      <div class="flex items-center gap-2">
        <Button size="sm" variant="secondary" onPress={() => range.set([null, 5000])}>
          Up to €50
        </Button>
        <Button id="mid" size="sm" variant="secondary" onPress={() => range.set([8000, 12000])}>
          €80 to €120
        </Button>
        <span id="range" class="ms-auto text-sm text-muted tabular-nums">
          {range()[0] ?? "any"} to {range()[1] ?? "any"}
        </span>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Presets />
    </div>
  );
}
