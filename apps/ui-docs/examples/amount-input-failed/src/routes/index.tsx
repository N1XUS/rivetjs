import { AmountInput } from "@rivetjs/ui/amount-input";

export const head = { title: "AmountInput: When it does not go through" };

// #region demo
let tries = 0;
const transfer = async () => {
  await new Promise((resolve) => setTimeout(resolve, 900));
  if (tries++ === 0) throw new Error("No connection to the bank");
};

export function Refused() {
  return (
    <AmountInput
      class="h-dvh max-h-150 max-w-sm p-4"
      currency="EUR"
      balance={60000}
      defaultValue={4850}
      onSend={() => transfer()}
      labels={{ error: (error) => (error as Error).message }}
    >
      <p class="text-center text-sm text-muted">Rent for the garage, December</p>
    </AmountInput>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center bg-surface">
      <Refused />
    </div>
  );
}
