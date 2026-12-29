import { PriceRange } from "@rivetjs/ui/price-range";

export const head = { title: "PriceRange: Price on the handle" };

// #region demo
// 24 pairs of shoes, in cents.
const PRICES = [
  2900, 3500, 3900, 4900, 4900, 5500, 5900, 6500, 6900, 6900, 7500, 7900, 7900, 8500, 8900, 9500, 9900, 10900, 11900, 12900, 14900, 15900, 18900, 24900,
];

export function Bubbles() {
  return (
    <PriceRange class="w-full max-w-md gap-12" currency="EUR" defaultValue={[4000, 12000]} max={20000} values={PRICES}>
      <PriceRange.Graph
        handle={({ end, price, isHeld }) => (
          <span
            id={end}
            class={`absolute bottom-10 left-1/2 -translate-x-1/2 rounded-full bg-overlay px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-overlay-foreground tabular-nums shadow-overlay transition-[scale] ${isHeld() ? "scale-125" : ""}`}
          >
            {price()}
          </span>
        )}
      />
    </PriceRange>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bubbles />
    </div>
  );
}
