import { PromoCode } from "@rivetjs/ui/promo-code";
import type { PromoAnswer } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode: Offers" };

// #region demo
const OFFERS = ["SPRING10", "STUDENT"];

const check = async (code: string): Promise<PromoAnswer> => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  if (code === "SPRING10") return { status: "accepted", amount: 1000 };
  return { status: "refused", reason: code === "STUDENT" ? "STUDENT needs a student account." : `There is no code ${code}.` };
};

export function Offers() {
  return (
    <PromoCode class="w-full max-w-sm" onApply={check}>
      <div class="flex flex-wrap gap-2">
        {OFFERS.map((code) => (
          <PromoCode.Offer code={code}>{(offer) => (offer.isApplied() ? `${code} in use` : `Use ${code}`)}</PromoCode.Offer>
        ))}
      </div>
      <PromoCode.Field />
    </PromoCode>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Offers />
    </div>
  );
}
