import { AmountInput } from "@rivetjs/ui/amount-input";

export const head = { title: "AmountInput: Usage" };

// #region demo
/** Your request to the bank. */
const transfer = (_cents: number) => new Promise((resolve) => setTimeout(resolve, 900));

export function Send() {
  return <AmountInput class="h-dvh max-h-150 max-w-sm p-4" currency="EUR" balance={124050} onSend={(cents) => transfer(cents)} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center">
      <Send />
    </div>
  );
}
