import { Icon } from "@rivetjs/kit/icon";
import { PaymentCard } from "@rivetjs/ui/payment-card";
import { Globe, Landmark } from "lucide";

export const head = { title: "PaymentCard: Custom faces" };

// #region demo
const reveal = async () => ({ number: "370012345678412", code: "3180" });

export function Business() {
  return (
    <PaymentCard label="Business" last4="8412" expiry="06/31" holder="Studio Moreno" groups={[4, 6, 5]} codeLength={4} onReveal={reveal}>
      <PaymentCard.Card>
        <PaymentCard.Front>
          <div class="flex items-center justify-between">
            <span class="flex items-center gap-2 text-base font-semibold">
              <Icon icon={Landmark} size={20} /> Nordbank
            </span>
            <Icon icon={Globe} size={28} />
          </div>
          <div>
            <PaymentCard.Number />
            <p>Studio Moreno</p>
          </div>
        </PaymentCard.Front>
        <PaymentCard.Back>
          <PaymentCard.Detail field="number" />
          <div class="flex items-end justify-between">
            <PaymentCard.Detail name="IBAN" value="DE89 3704 0044 0532 0130 00">
              DE89 … 3000
            </PaymentCard.Detail>
            <PaymentCard.Detail field="expiry" />
            <PaymentCard.Detail field="code" />
          </div>
        </PaymentCard.Back>
      </PaymentCard.Card>
      <PaymentCard.Actions />
    </PaymentCard>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Business />
    </div>
  );
}
