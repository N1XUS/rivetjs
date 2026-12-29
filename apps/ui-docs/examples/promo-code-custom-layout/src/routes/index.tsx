import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { PromoCode, usePromoCode } from "@rivetjs/ui/promo-code";
import type { PromoAnswer } from "@rivetjs/ui/promo-code";
import { Gift, PartyPopper } from "lucide";

export const head = { title: "PromoCode: Custom Layout" };

// #region demo
const GOODS = 6400;

function Heading() {
  const promo = usePromoCode();
  return <Card.Title id="heading">{promo.state() === "accepted" ? `${promo.code()} is in` : "Your basket"}</Card.Title>;
}

export function CustomLayout() {
  const answer = signal<PromoAnswer | null>(null);
  const isUsed = () => answer()?.status === "accepted";
  return (
    <Card class="w-full max-w-sm">
      <PromoCode answer={answer} onApply={() => ({ status: "accepted", amount: 1500 })}>
        <Heading />
        <PromoCode.Summary class="mt-0">
          <PromoCode.Line amount={GOODS}>Two candles</PromoCode.Line>
          <PromoCode.Discount>
            {(discount) => (
              <>
                <PromoCode.DiscountName class="flex items-center gap-2">
                  {discount.name()}
                  <Button id="away" size="sm" variant="ghost" onPress={discount.remove}>
                    Take it out
                  </Button>
                </PromoCode.DiscountName>
                <PromoCode.DiscountAmount />
              </>
            )}
          </PromoCode.Discount>
          <PromoCode.Line amount={isUsed() ? GOODS - 1500 : GOODS} oldAmount={isUsed() ? GOODS : undefined} isTotal>
            Total
          </PromoCode.Line>
        </PromoCode.Summary>
        <PromoCode.Field>
          <PromoCode.Pill>
            <PromoCode.Icon>{(pill) => <Icon icon={pill.state() === "accepted" ? PartyPopper : Gift} />}</PromoCode.Icon>
            <PromoCode.Invite>Is it a present?</PromoCode.Invite>
            <PromoCode.Input />
            <PromoCode.End />
          </PromoCode.Pill>
          <PromoCode.Note />
        </PromoCode.Field>
      </PromoCode>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomLayout />
    </div>
  );
}
