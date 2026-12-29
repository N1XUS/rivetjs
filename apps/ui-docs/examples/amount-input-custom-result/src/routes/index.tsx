import { Icon } from "@rivetjs/kit/icon";
import { AmountInput } from "@rivetjs/ui/amount-input";
import { Button } from "@rivetjs/ui/button";
import { Link } from "@rivetjs/ui/link";
import { ScanFace } from "lucide";

export const head = { title: "AmountInput: Custom button and result" };

// #region demo
const pay = (_cents: number) => new Promise((resolve) => setTimeout(resolve, 900));

export function Pay() {
  return (
    <AmountInput class="h-dvh max-h-155 max-w-sm p-4" currency="EUR" defaultValue={4290} closeAfter={0} onSend={(cents) => pay(cents)}>
      <p class="text-center font-medium">Kaffee Nord</p>
      <AmountInput.Value />
      <AmountInput.Note />
      <AmountInput.Keypad />
      <AmountInput.Result>
        {({ amount, close }) => (
          <>
            <p class="text-lg font-semibold">{amount()} to Kaffee Nord</p>
            <Link href="#receipt">View the receipt</Link>
            <Button id="again" class="mx-auto mt-4 flex" size="sm" variant="secondary" onPress={close}>
              Pay again
            </Button>
          </>
        )}
      </AmountInput.Result>
      <AmountInput.Submit done={<AmountInput.Done>Back to the shop</AmountInput.Done>}>
        {({ amount, hasFailed }) => (
          <span class="flex items-center gap-2">
            <Icon icon={ScanFace} size={20} />
            {hasFailed() ? "Try again" : `Pay ${amount()}`}
          </span>
        )}
      </AmountInput.Submit>
    </AmountInput>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center">
      <Pay />
    </div>
  );
}
