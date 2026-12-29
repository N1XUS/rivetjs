import { signal } from "@rivetjs/reactivity";
import { PromoCode } from "@rivetjs/ui/promo-code";
import type { PromoState } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode: Another Format" };

// #region demo
const dashed = (text: string) => {
  const signs = text.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return signs.length > 4 ? `${signs.slice(0, 4)}-${signs.slice(4, 8)}` : signs;
};

export function GiftCard() {
  const state = signal<PromoState>("idle");
  return (
    <div class="w-full max-w-sm">
      <PromoCode
        labels={{ add: "Add a gift card", placeholder: "ABCD-1234" }}
        maxLength={9}
        normalize={dashed}
        onApply={(code) => (code.length === 9 ? { status: "accepted", amount: 5000 } : { status: "refused", reason: "A gift card has eight signs." })}
        onStateChange={(next) => state.set(next)}
      />
      <p class="ps-5 text-sm text-muted">
        State: <span id="state">{state()}</span>
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <GiftCard />
    </div>
  );
}
