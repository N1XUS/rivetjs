import { formatMoney } from "@rivetjs/cdk/money";
import { signal } from "@rivetjs/reactivity";
import { AmountInput } from "@rivetjs/ui/amount-input";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";

export const head = { title: "AmountInput: Top up in a form" };

// #region demo
const PRESETS = [2000, 5000, 10000];

export function TopUp() {
  const amount = signal(2000);
  const booked = signal(0);
  return (
    <Card class="w-full max-w-sm">
      <Card.Header>
        <Card.Title>Top up the travel card</Card.Title>
        <Card.Description>From Checking, ends in 2841</Card.Description>
      </Card.Header>
      <Card.Content>
        <form
          class="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            booked.set(amount());
          }}
        >
          <AmountInput name="amount" showKeypad={false} value={amount} labels={{ amount: "Amount to top up" }} />
          <div class="flex justify-center gap-2">
            {PRESETS.map((preset) => (
              <Button id={`preset-${preset}`} variant="secondary" size="sm" onPress={() => amount.set(preset)}>
                {formatMoney(preset, { currency: "USD", trimZeros: true })}
              </Button>
            ))}
          </div>
          <Button type="submit" fullWidth isDisabled={!amount()}>
            Top up
          </Button>
          <p id="booked" role="status" class="min-h-5 text-center text-sm text-muted">
            {booked() ? `${formatMoney(booked(), { currency: "USD" })} is on its way to your card` : ""}
          </p>
        </form>
      </Card.Content>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <TopUp />
    </div>
  );
}
