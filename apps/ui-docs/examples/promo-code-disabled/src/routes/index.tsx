import { PromoCode } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode: Disabled" };

// #region demo
const refuse = () => ({ status: "refused", reason: "The order is paid." }) as const;

export function Disabled() {
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <PromoCode id="empty" isDisabled onApply={refuse} />
      <PromoCode id="used" isDisabled defaultCode="SPRING10" defaultAnswer={{ status: "accepted", amount: 1000 }} onApply={refuse} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Disabled />
    </div>
  );
}
