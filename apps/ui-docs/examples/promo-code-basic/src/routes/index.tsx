import { PromoCode } from "@rivetjs/ui/promo-code";
import type { PromoAnswer } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode" };

// #region demo
const check = (code: string): PromoAnswer =>
  code === "SPRING10" ? { status: "accepted", amount: 1000 } : { status: "refused", reason: `There is no code ${code}.` };

export function Basic() {
  return <PromoCode class="w-full max-w-sm" onApply={check} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Basic />
    </div>
  );
}
