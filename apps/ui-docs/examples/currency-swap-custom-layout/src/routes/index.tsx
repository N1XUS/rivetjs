import { formatMoney } from "@rivetjs/cdk/money";
import { Button } from "@rivetjs/ui/button";
import { CurrencySwap, useCurrencySwap } from "@rivetjs/ui/currency-swap";

export const head = { title: "CurrencySwap: Custom layout" };

// #region demo
/** What one euro is. Invented rates. */
const EURO: Record<string, number> = { EUR: 1, USD: 1.086, GBP: 0.8412 };
const rate = (from: string, to: string) => EURO[to]! / EURO[from]!;
const newRate = () => new Promise((resolve) => setTimeout(resolve, 1500));

function Exchange() {
  const { hold, received, value } = useCurrencySwap();
  return (
    <Button fullWidth id="go" isDisabled={hold.state() !== "held"} size="lg">
      Get {formatMoney(received(), { currency: value().to })}
    </Button>
  );
}

export function Checkout() {
  return (
    <CurrencySwap class="max-w-sm" defaultValue={{ from: "EUR", to: "USD", amount: 25000 }} holdFor={5} rate={rate} onExpire={newRate}>
      <CurrencySwap.Picks>
        <CurrencySwap.Pick currency="USD">Dollar</CurrencySwap.Pick>
        <CurrencySwap.Pick currency="GBP">Pound</CurrencySwap.Pick>
      </CurrencySwap.Picks>
      <CurrencySwap.Sides />
      <CurrencySwap.Rate class="justify-between">
        <CurrencySwap.Quote id="deal">
          {(state) => {
            const { value } = useCurrencySwap();
            return (
              <>
                You get {state.rate().toFixed(4)} {value().to} for each {value().from}
              </>
            );
          }}
        </CurrencySwap.Quote>
        <CurrencySwap.Hold class="min-w-40 justify-end" />
      </CurrencySwap.Rate>
      <Exchange />
    </CurrencySwap>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Checkout />
    </div>
  );
}
