import { CurrencySwap } from "@rivetjs/ui/currency-swap";

export const head = { title: "CurrencySwap: Tailwind CSS" };

// #region demo
/** What one euro is. Invented rates. */
const EURO: Record<string, number> = { EUR: 1, USD: 1.086, GBP: 0.8412 };
const rate = (from: string, to: string) => EURO[to]! / EURO[from]!;

export function CustomStyles() {
  return (
    <CurrencySwap
      class="max-w-sm [--currency-swap-background:var(--background)] [--currency-swap-side:var(--background)] [--currency-swap-size:26px]"
      defaultValue={{ from: "EUR", to: "USD", amount: 25000 }}
      rate={rate}
    >
      <CurrencySwap.Sides>
        <CurrencySwap.Side class="rounded-xl border border-border" role="pay" />
        <CurrencySwap.Turn class="bg-foreground text-background" />
        <CurrencySwap.Side class="rounded-xl border border-border" role="get" />
      </CurrencySwap.Sides>
      <CurrencySwap.Rate class="justify-center text-muted">
        <CurrencySwap.Quote />
      </CurrencySwap.Rate>
    </CurrencySwap>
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
