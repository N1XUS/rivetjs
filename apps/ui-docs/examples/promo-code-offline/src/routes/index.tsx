import { Card } from "@rivetjs/ui/card";
import { PromoCode } from "@rivetjs/ui/promo-code";
import type { PromoAnswer } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode: When no answer comes" };

// #region demo
export function Offline() {
  let tries = 0;
  let removals = 0;
  const wait = () => new Promise((resolve) => setTimeout(resolve, 600));
  return (
    <Card class="w-full max-w-sm">
      <Card.Header>
        <Card.Title>Have a code from a friend?</Card.Title>
      </Card.Header>
      <Card.Content>
        <PromoCode
          onApply={async (): Promise<PromoAnswer> => {
            await wait();
            if (++tries === 1) throw new Error("offline");
            return { status: "accepted" };
          }}
          onRemove={async () => {
            await wait();
            if (++removals === 1) throw new Error("offline");
          }}
        />
      </Card.Content>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Offline />
    </div>
  );
}
