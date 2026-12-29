import { formatMoney } from "@rivetjs/cdk/money";
import { Button } from "@rivetjs/ui/button";
import { CurrencySwap } from "@rivetjs/ui/currency-swap";

export const head = { title: "CurrencySwap: Custom side" };

// #region demo
/** What one euro is. Invented rates. */
const EURO: Record<string, number> = { EUR: 1, USD: 1.086, GBP: 0.8412 };
const rate = (from: string, to: string) => EURO[to]! / EURO[from]!;
const BALANCE: Record<string, number> = { EUR: 120000, USD: 8410 };

const Side = (props: { role: "pay" | "get" }) => (
  <CurrencySwap.Side role={props.role}>
    {({ amount, currency, defaultChildren, role, setAmount }) => (
      <>
        {defaultChildren()}
        <div class="col-span-full flex h-8 items-center justify-between text-sm text-muted">
          <span>Balance {formatMoney(BALANCE[currency()]!, { currency: currency() })}</span>
          {role() === "pay" && amount() !== BALANCE[currency()] && (
            <Button aria-label="Use all" class="[--button-bg:var(--surface)]" size="sm" variant="secondary" onPress={() => setAmount(BALANCE[currency()]!)}>
              Max
            </Button>
          )}
        </div>
      </>
    )}
  </CurrencySwap.Side>
);

export function Balance() {
  return (
    <CurrencySwap class="max-w-sm" defaultValue={{ from: "EUR", to: "USD", amount: 25000 }} rate={rate}>
      <CurrencySwap.Sides>
        <Side role="pay" />
        <CurrencySwap.Turn />
        <Side role="get" />
      </CurrencySwap.Sides>
      <CurrencySwap.Rate />
    </CurrencySwap>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Balance />
    </div>
  );
}
