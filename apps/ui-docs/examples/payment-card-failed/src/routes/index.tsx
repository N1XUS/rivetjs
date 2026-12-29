import { PaymentCard } from "@rivetjs/ui/payment-card";

export const head = { title: "PaymentCard: When the bank says no" };

// #region demo
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Refuses the first time. */
const onceRefused = () => {
  let tries = 0;
  return async () => {
    await wait(600);
    if (tries++ === 0) throw new Error("Refused");
  };
};
const askForDetails = onceRefused();
const askToFreeze = onceRefused();

export function Travel() {
  return (
    <PaymentCard
      label="Travel"
      last4="3184"
      expiry="02/28"
      holder="Noor Haddad"
      note="Works in 41 countries"
      onReveal={async () => {
        await askForDetails();
        return { number: "4000002760003184", code: "907" };
      }}
      onFreezeChange={askToFreeze}
    />
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Travel />
    </div>
  );
}
