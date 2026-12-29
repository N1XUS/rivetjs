import { CurrencySwap } from "@rivetjs/ui/currency-swap";

export const head = { title: "CurrencySwap: Two currencies" };

// #region demo
/** What one euro is. Invented rates. */
const EURO: Record<string, number> = { EUR: 1, USD: 1.086, GBP: 0.8412 };
const rate = (from: string, to: string) => EURO[to]! / EURO[from]!;

export function Exchange() {
  return <CurrencySwap class="max-w-sm" defaultValue={{ from: "EUR", to: "USD", amount: 25000 }} rate={rate} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Exchange />
    </div>
  );
}
