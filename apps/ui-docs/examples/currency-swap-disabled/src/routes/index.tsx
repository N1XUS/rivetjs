import { CurrencySwap } from "@rivetjs/ui/currency-swap";

export const head = { title: "CurrencySwap: Disabled" };

// #region demo
/** What one euro is. Invented rates. */
const EURO: Record<string, number> = { EUR: 1, USD: 1.086, GBP: 0.8412 };
const rate = (from: string, to: string) => EURO[to]! / EURO[from]!;

export function Closed() {
  return <CurrencySwap isDisabled class="max-w-sm" currencies={["EUR", "USD", "GBP"]} defaultValue={{ from: "EUR", to: "USD", amount: 25000 }} rate={rate} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Closed />
    </div>
  );
}
