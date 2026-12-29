import { formatMoney } from "@rivetjs/cdk/money";
import { signal } from "@rivetjs/reactivity";
import { Card } from "@rivetjs/ui/card";
import { NumberStepper } from "@rivetjs/ui/number-stepper";
import { PromoCode } from "@rivetjs/ui/promo-code";
import type { PromoAnswer } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode: A code that waits for more" };

// #region demo
const LAMP = 8900;
const MUG = 1800;
const LEAST = 10000;

export function Basket() {
  const mugs = signal(0);
  const code = signal("");
  const goods = () => LAMP + mugs() * MUG;
  const judge = (asked: string): PromoAnswer => {
    if (asked !== "HUNDRED") return { status: "refused", reason: `There is no code ${asked}. Try HUNDRED.` };
    if (goods() >= LEAST) return { status: "accepted", amount: 2000 };
    return { status: "waiting", reason: `${formatMoney(LEAST - goods(), { currency: "EUR" })} more and HUNDRED takes €20 off.` };
  };
  /** Follows the basket: nobody has to send the code again. */
  const answer = () => (code() ? judge(code()) : null);
  const discount = () => {
    const now = answer();
    return now?.status === "accepted" ? now.amount! : 0;
  };
  return (
    <Card class="w-full max-w-sm gap-5">
      <div class="flex items-center justify-between gap-4">
        <div>
          <p class="font-medium">Mugs to go with the lamp</p>
          <p class="text-sm text-muted tabular-nums">€18 each</p>
        </div>
        <NumberStepper aria-label="Mugs" minValue={0} maxValue={6} value={mugs()} onChange={(count) => mugs.set(count)}>
          <NumberStepper.Group>
            <NumberStepper.DecrementButton />
            <NumberStepper.Value />
            <NumberStepper.IncrementButton />
          </NumberStepper.Group>
        </NumberStepper>
      </div>
      <PromoCode currency="EUR" code={code} answer={answer} onApply={judge}>
        <PromoCode.Field />
        <PromoCode.Summary>
          <PromoCode.Line amount={goods()}>Products</PromoCode.Line>
          <PromoCode.Discount />
          <PromoCode.Line amount={goods() - discount()} isTotal>
            Total
          </PromoCode.Line>
        </PromoCode.Summary>
      </PromoCode>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Basket />
    </div>
  );
}
