import { signal } from "@rivetjs/reactivity";
import { AmountInput } from "@rivetjs/ui/amount-input";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "AmountInput: Other currencies" };

// #region demo
const MARKETS = {
  EUR: { name: "Berlin", locale: "de-DE", amount: 125000 },
  JPY: { name: "Osaka", locale: "ja-JP", amount: 18000 },
  KWD: { name: "Kuwait", locale: "en-GB", amount: 42750 },
};
type Currency = keyof typeof MARKETS;

export function Currencies() {
  const currency = signal<Currency>("EUR");
  const amount = signal(MARKETS.EUR.amount);
  return (
    <AmountInput class="h-dvh max-h-140 max-w-sm p-4" currency={currency()} locale={MARKETS[currency()].locale} value={amount}>
      <Segment
        aria-label="Where to"
        class="mx-auto"
        selectedKey={currency()}
        onSelectionChange={(key) => {
          currency.set(key as Currency);
          amount.set(MARKETS[key as Currency].amount);
        }}
      >
        {(Object.keys(MARKETS) as Currency[]).map((key) => (
          <Segment.Item id={key}>{MARKETS[key].name}</Segment.Item>
        ))}
      </Segment>
    </AmountInput>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center bg-surface">
      <Currencies />
    </div>
  );
}
