import { AmountInput } from "@rivetjs/ui/amount-input";
import { Avatar } from "@rivetjs/ui/avatar";
import mia from "../assets/avatar-person-1.jpg?image";

export const head = { title: "AmountInput: Sending money" };

// #region demo
/** Your request to the bank. */
const transfer = (_cents: number) => new Promise((resolve) => setTimeout(resolve, 1000));

export function SendMoney() {
  return (
    <AmountInput class="h-dvh max-h-160 max-w-sm p-4" currency="EUR" balance={124050} onSend={(cents) => transfer(cents)}>
      <div class="flex items-center gap-3">
        <Avatar>
          <Avatar.Image alt="" src={mia.src} />
          <Avatar.Fallback>ML</Avatar.Fallback>
        </Avatar>
        <div>
          <p class="font-medium">Mia Laurent</p>
          <p class="text-sm text-muted">DE89 •••• 3000</p>
        </div>
      </div>
    </AmountInput>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center bg-surface">
      <SendMoney />
    </div>
  );
}
