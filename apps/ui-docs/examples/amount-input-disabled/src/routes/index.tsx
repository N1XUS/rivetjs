import { AmountInput } from "@rivetjs/ui/amount-input";

export const head = { title: "AmountInput: Disabled" };

// #region demo
export function Disabled() {
  return <AmountInput class="h-dvh max-h-140 max-w-sm p-4" currency="EUR" defaultValue={2550} balance={124050} onSend={() => {}} isDisabled />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center">
      <Disabled />
    </div>
  );
}
