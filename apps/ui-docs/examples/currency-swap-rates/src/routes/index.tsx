import { signal } from "@rivetjs/reactivity";
import { Card } from "@rivetjs/ui/card";
import { CurrencySwap } from "@rivetjs/ui/currency-swap";

export const head = { title: "CurrencySwap: A rate that is held" };

// #region demo
/** What one euro is. Invented rates. */
const euro = signal<Record<string, number>>({ EUR: 1, USD: 1.086, GBP: 0.8412, UAH: 45.18 });

const rate = (from: string, to: string) => euro()[to]! / euro()[from]!;

/** Your request for new rates. */
const refresh = async () => {
  await new Promise((resolve) => setTimeout(resolve, 700));
  const change = 1 + Math.sin(performance.now()) * 0.002;
  euro.set({ ...euro(), USD: 1.086 * change, GBP: 0.8412 / change, UAH: 45.18 * change });
};

/** How far a currency stood from today's price on one of the last twenty days, as your API would send it. */
const drift = (currency: string, day: number) => {
  const seed = currency.charCodeAt(0) + currency.charCodeAt(1);
  return 1 + 0.01 * Math.sin((day + seed) / 2.6) + 0.004 * Math.cos((day * seed) / 9);
};

/** One price through the other, so the way back is the mirrored line. */
const trend = (from: string, to: string) => Array.from({ length: 20 }, (_, day) => (rate(from, to) * drift(to, day)) / drift(from, day));

export function Exchange() {
  return (
    <Card class="w-full max-w-sm">
      <Card.Content>
        <CurrencySwap
          defaultValue={{ from: "EUR", to: "USD", amount: 25000 }}
          currencies={["EUR", "USD", "GBP", "UAH"]}
          rate={rate}
          trend={trend}
          holdFor={20}
          onExpire={refresh}
        />
      </Card.Content>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Exchange />
    </div>
  );
}
