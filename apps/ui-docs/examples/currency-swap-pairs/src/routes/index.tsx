import { formatMoney } from "@rivetjs/cdk/money";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { CurrencySwap, type CurrencySwapValue } from "@rivetjs/ui/currency-swap";

export const head = { title: "CurrencySwap: Your own picker" };

// #region demo
/** What one euro is. Invented rates. */
const EURO: Record<string, number> = { EUR: 1, GBP: 0.8412, JPY: 163.4, PLN: 4.262, CHF: 0.9438 };

const PAIRS: (CurrencySwapValue & { name: string })[] = [
  { name: "Rent in Kraków", from: "EUR", to: "PLN", amount: 64000 },
  { name: "Trip to Osaka", from: "GBP", to: "JPY", amount: 15000 },
  { name: "Ski pass", from: "EUR", to: "CHF", amount: 31500 },
];

export function SavedPairs() {
  const value = signal<CurrencySwapValue>(PAIRS[0]!);
  return (
    <Card class="w-full max-w-sm">
      <Card.Header>
        <Card.Title>Saved exchanges</Card.Title>
        <Card.Description id="now">
          {value().from} to {value().to}
        </Card.Description>
      </Card.Header>
      <Card.Content class="flex flex-col gap-4">
        <CurrencySwap value={value} rate={(from, to) => EURO[to]! / EURO[from]!} />
        <div class="grid gap-2">
          {PAIRS.map((pair, i) => (
            <Button
              id={`pair-${i}`}
              variant="secondary"
              fullWidth
              class="justify-between"
              onPress={() => value.set({ from: pair.from, to: pair.to, amount: pair.amount })}
            >
              <span>{pair.name}</span>
              <span class="text-muted">{formatMoney(pair.amount, { currency: pair.from, trimZeros: true })}</span>
            </Button>
          ))}
        </div>
      </Card.Content>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <SavedPairs />
    </div>
  );
}
