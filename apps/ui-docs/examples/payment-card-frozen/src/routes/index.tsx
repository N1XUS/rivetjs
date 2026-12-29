import { PaymentCard } from "@rivetjs/ui/payment-card";

export const head = { title: "PaymentCard: Frozen" };

// #region demo
export function Frozen() {
  return <PaymentCard label="Subscriptions" last4="5518" expiry="04/30" holder="Ada Winter" note="€45 a month" defaultFrozen isSilent />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Frozen />
    </div>
  );
}
