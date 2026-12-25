import { convertMinor, formatMoney } from "@rivetjs/cdk/money";
import { signal } from "@rivetjs/reactivity";
import { Card } from "@rivetjs/ui/card";
import { CurrencySwap, type CurrencySwapValue } from "@rivetjs/ui/currency-swap";
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";

export const head = { title: "CurrencySwap: Exchange and confirm" };

// #region demo
const EURO: Record<string, number> = { EUR: 1, USD: 1.086, GBP: 0.8412 };
const rate = (from: string, to: string) => EURO[to]! / EURO[from]!;

let tries = 0;
const refresh = async () => {
  await new Promise((resolve) => setTimeout(resolve, 600));
  if (tries++ === 0) throw new Error("offline");
};

export function ExchangeNow() {
  const start = { from: "EUR", to: "USD", amount: 40000 };
  const value = signal<CurrencySwapValue>(start);
  const received = signal(convertMinor(start.amount, rate(start.from, start.to), start.from, start.to));
  return (
    <Card class="w-full max-w-sm">
      <Card.Header>
        <Card.Title>Exchange</Card.Title>
        <Card.Description>From your main account. No fee today.</Card.Description>
      </Card.Header>
      <Card.Content class="flex flex-col gap-5">
        <CurrencySwap
          value={value}
          currencies={["EUR", "USD", "GBP"]}
          rate={rate}
          holdFor={8}
          onExpire={refresh}
          onChange={(_, amount) => received.set(amount)}
        />
        <SlideToConfirm
          label={`Slide to get ${formatMoney(received(), { currency: value().to, trimZeros: true })}`}
          actionLabel="Exchange"
          doneLabel="Exchanged"
          onConfirm={() => new Promise((resolve) => setTimeout(resolve, 900))}
        />
      </Card.Content>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <ExchangeNow />
    </div>
  );
}
