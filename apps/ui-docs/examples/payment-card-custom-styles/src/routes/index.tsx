import { PaymentCard } from "@rivetjs/ui/payment-card";

export const head = { title: "PaymentCard: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <PaymentCard
      class="[--payment-card-background:var(--foreground)] [--payment-card-foreground:var(--background)] [--payment-card-radius:10px] [--payment-card-width:280px]"
      label="Metal"
      last4="0042"
      expiry="01/31"
      holder="Ida Berg"
    >
      <PaymentCard.Card class="py-2" />
      <PaymentCard.Actions>
        <PaymentCard.TurnButton class="rounded-lg bg-transparent underline underline-offset-4" />
      </PaymentCard.Actions>
    </PaymentCard>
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
