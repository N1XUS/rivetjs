import { formatMoney } from "@rivetjs/cdk/money";
import { AmountInput, useAmountInput } from "@rivetjs/ui/amount-input";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "AmountInput: Presets and a second currency" };

// #region demo
const transfer = (_cents: number) => new Promise((resolve) => setTimeout(resolve, 900));
const RATE = 1.08;
const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "back"];

function Presets() {
  const { take } = useAmountInput();
  return [2000, 5000, 10000].map((cents) => (
    <Button id={`preset-${cents}`} size="sm" variant="secondary" onPress={() => take(cents)}>
      {formatMoney(cents, { currency: "EUR", trimZeros: true })}
    </Button>
  ));
}

function Dollars() {
  const { value } = useAmountInput();
  return <span class="text-muted tabular-nums">about {formatMoney(Math.round(value() * RATE), { currency: "USD" })}</span>;
}

export function Send() {
  return (
    <AmountInput class="h-dvh max-h-160 max-w-sm p-4" currency="EUR" onSend={(cents) => transfer(cents)}>
      <AmountInput.Value />
      <AmountInput.Note>
        <Dollars />
      </AmountInput.Note>
      <AmountInput.Aside class="flex justify-center gap-2">
        <Presets />
      </AmountInput.Aside>
      <AmountInput.Keypad keys={keys} />
      <AmountInput.Result />
      <AmountInput.Submit />
    </AmountInput>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center">
      <Send />
    </div>
  );
}
