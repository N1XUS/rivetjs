import { PriceRange } from "@rivetjs/ui/price-range";

export const head = { title: "PriceRange: Tailwind CSS" };

// #region demo
// 24 pairs of shoes, in cents.
const PRICES = [
  2900, 3500, 3900, 4900, 4900, 5500, 5900, 6500, 6900, 6900, 7500, 7900, 7900, 8500, 8900, 9500, 9900, 10900, 11900, 12900, 14900, 15900, 18900, 24900,
];

export function CustomStyles() {
  return (
    <PriceRange
      class="w-full max-w-md [--price-range-color:var(--success)] [--price-range-height:120px]"
      currency="EUR"
      defaultValue={[4000, 12000]}
      form="bars"
      max={20000}
      values={PRICES}
    >
      <PriceRange.Fields class="justify-between">
        <PriceRange.Field class="rounded-md bg-transparent ring-1 ring-border" end="from" />
        <PriceRange.Field class="rounded-md bg-transparent ring-1 ring-border" end="to" />
      </PriceRange.Fields>
      <PriceRange.Graph />
    </PriceRange>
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
