import { Icon } from "@rivetjs/kit/icon";
import { Card } from "@rivetjs/ui/card";
import { PriceRange, usePriceRange } from "@rivetjs/ui/price-range";
import { Footprints } from "lucide";

export const head = { title: "PriceRange: Custom layout" };

// #region demo
// 24 pairs of shoes, in cents.
const PRICES = [
  2900, 3500, 3900, 4900, 4900, 5500, 5900, 6500, 6900, 6900, 7500, 7900, 7900, 8500, 8900, 9500, 9900, 10900, 11900, 12900, 14900, 15900, 18900, 24900,
];

function Title() {
  const { count, from, to, isFull, clear } = usePriceRange();
  return (
    <div class="flex items-baseline justify-between gap-3">
      <h2 id="title" class="font-semibold tabular-nums">
        {count()} pairs, {isFull() ? "any price" : `${from()} to ${to()}`}
      </h2>
      <button id="reset" type="button" class="cursor-pointer text-sm text-accent-soft-foreground underline" onClick={clear}>
        Reset
      </button>
    </div>
  );
}

export function Shoes() {
  return (
    <Card class="w-full max-w-md">
      <PriceRange class="gap-5" currency="EUR" max={20000} min={2000} values={PRICES}>
        <Title />
        <PriceRange.Graph />
        <PriceRange.Fields class="grid grid-cols-2 gap-3">
          <div class="grid gap-1 text-sm text-muted">
            From
            <PriceRange.Field end="from" />
          </div>
          <div class="grid gap-1 text-sm text-muted">
            To
            <PriceRange.Field end="to" />
          </div>
        </PriceRange.Fields>
        <PriceRange.Action>
          <Icon class="size-5" icon={Footprints} />
          <PriceRange.Count />
        </PriceRange.Action>
      </PriceRange>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Shoes />
    </div>
  );
}
