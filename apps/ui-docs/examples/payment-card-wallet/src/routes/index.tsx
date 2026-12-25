import { PaymentCard } from "@rivetjs/ui/payment-card";

import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "PaymentCard: Details on the back" };

// #region demo
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Your request, after a passkey or a code. A test number, nobody can pay with it. */
const reveal = async () => {
  await wait(700);
  return { number: "4000 0012 3456 2841", code: "318" };
};

export function Everyday() {
  return (
    <PaymentCard
      label="Everyday"
      last4="2841"
      expiry="09/29"
      holder="Mia Laurent"
      art={tide.src}
      note="€1,240 of €2,000 left this month"
      onReveal={reveal}
      onFreezeChange={() => wait(600)}
    />
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Everyday />
    </div>
  );
}
