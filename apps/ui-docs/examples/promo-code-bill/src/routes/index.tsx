import { signal } from "@rivetjs/reactivity";
import { Card } from "@rivetjs/ui/card";
import { PromoCode } from "@rivetjs/ui/promo-code";
import type { PromoAnswer } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode: Down to the total" };

// #region demo
const GOODS = 11800;
const DELIVERY = 490;

/** In an app this asks the server. */
const check = async (code: string): Promise<PromoAnswer> => {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (code === "SPRING10") return { status: "accepted", amount: GOODS / 10 };
  return { status: "refused", reason: code === "WINTER" ? "WINTER ended on March 1." : `There is no code ${code}.` };
};

export function Bill() {
  const answer = signal<PromoAnswer | null>(null);
  const discount = () => {
    const now = answer();
    return now?.status === "accepted" ? now.amount! : 0;
  };
  const delivery = () => (discount() ? 0 : DELIVERY);
  return (
    <Card class="w-full max-w-sm">
      <PromoCode currency="EUR" answer={answer} onApply={check}>
        <PromoCode.Field />
        <PromoCode.Summary>
          <PromoCode.Line amount={GOODS}>3 products</PromoCode.Line>
          <PromoCode.Discount />
          <PromoCode.Line amount={delivery()} zeroLabel="Free">
            Delivery
          </PromoCode.Line>
          <PromoCode.Line amount={GOODS - discount() + delivery()} isTotal>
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
      <Bill />
    </div>
  );
}
