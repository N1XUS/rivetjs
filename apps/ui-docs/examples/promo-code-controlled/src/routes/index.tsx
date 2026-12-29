import { batch, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { PromoCode } from "@rivetjs/ui/promo-code";
import type { PromoAnswer } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode: Controlled" };

// #region demo
const GIFT: PromoAnswer = { status: "accepted", amount: 2500 };

export function Controlled() {
  const code = signal("");
  const answer = signal<PromoAnswer | null>(null);
  const put = (nextCode: string, nextAnswer: PromoAnswer | null) =>
    batch(() => {
      code.set(nextCode);
      answer.set(nextAnswer);
    });
  const saved = () => {
    const now = answer();
    return now?.status === "accepted" ? `You save $${(now.amount! / 100).toFixed(2)}` : "No code";
  };
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <PromoCode code={code} answer={answer} onApply={(asked) => (asked === "GIFT25" ? GIFT : { status: "refused", reason: "Try GIFT25." })} />
      <div class="flex items-center gap-2">
        <Button id="gift" size="sm" variant="secondary" onPress={() => put("GIFT25", GIFT)}>
          Use my gift
        </Button>
        <Button id="clear" size="sm" variant="secondary" onPress={() => put("", null)}>
          Clear
        </Button>
        <span id="saved" class="ms-auto text-sm tabular-nums">
          {saved()}
        </span>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Controlled />
    </div>
  );
}
