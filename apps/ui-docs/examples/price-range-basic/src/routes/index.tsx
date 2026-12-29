import { PriceRange } from "@rivetjs/ui/price-range";

export const head = { title: "PriceRange: Shoes by price" };

// #region demo
// 24 pairs of shoes, in cents.
const PRICES = [
  2900, 3500, 3900, 4900, 4900, 5500, 5900, 6500, 6900, 6900, 7500, 7900, 7900, 8500, 8900, 9500, 9900, 10900, 11900, 12900, 14900, 15900, 18900, 24900,
];

export function Shoes() {
  return <PriceRange class="w-full max-w-md" currency="EUR" max={20000} values={PRICES} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Shoes />
    </div>
  );
}
