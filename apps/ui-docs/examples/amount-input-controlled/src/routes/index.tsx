import { formatMoney } from "@rivetjs/cdk/money";
import { signal } from "@rivetjs/reactivity";
import { AmountInput } from "@rivetjs/ui/amount-input";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "AmountInput: Controlled" };

// #region demo
const euro = (cents: number) => formatMoney(cents, { currency: "EUR" });

export function Controlled() {
  const amount = signal(0);
  const fee = () => (amount() ? 50 : 0);
  return (
    <div class="flex h-dvh max-h-140 w-full max-w-sm flex-col p-4">
      <AmountInput class="flex-1" currency="EUR" value={amount} maxLength={4} isSilent />
      <div class="flex items-center justify-between">
        <p id="sum" class="text-sm tabular-nums text-muted">
          {euro(amount())} + {euro(fee())} fee
        </p>
        <Button id="clear" size="sm" variant="secondary" onPress={() => amount.set(0)}>
          Clear
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center">
      <Controlled />
    </div>
  );
}
