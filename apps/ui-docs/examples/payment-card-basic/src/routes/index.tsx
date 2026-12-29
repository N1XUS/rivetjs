import { PaymentCard } from "@rivetjs/ui/payment-card";

export const head = { title: "PaymentCard: Usage" };

// #region demo
/** Your request, after a passkey or a code. A test number, nobody can pay with it. */
const reveal = async () => ({ number: "4000001234562841", code: "318" });

export function Everyday() {
  return <PaymentCard label="Everyday" last4="2841" expiry="09/29" holder="Mia Laurent" onReveal={reveal} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Everyday />
    </div>
  );
}
