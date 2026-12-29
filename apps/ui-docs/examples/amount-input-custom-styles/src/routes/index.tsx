import { AmountInput } from "@rivetjs/ui/amount-input";

export const head = { title: "AmountInput: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <AmountInput
      class="max-w-80 rounded-3xl bg-surface p-6 shadow-surface [--amount-input-button-height:44px] [--amount-input-key-height:44px] [--amount-input-size:44px]"
      balance={86000}
      onSend={() => new Promise((resolve) => setTimeout(resolve, 900))}
    >
      <AmountInput.Value class="min-h-16 font-mono" />
      <AmountInput.Note />
      <AmountInput.Keypad class="rounded-2xl bg-default/50" />
      <AmountInput.Result />
      <AmountInput.Submit />
    </AmountInput>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
