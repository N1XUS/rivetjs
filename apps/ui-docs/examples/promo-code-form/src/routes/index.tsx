import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { PromoCode } from "@rivetjs/ui/promo-code";
import type { PromoAnswer } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode: In a form" };

// #region demo
const CODES: Record<string, PromoAnswer> = { TEAM5: { status: "accepted", label: "Five seats for four" } };

export function Booking() {
  const sent = signal("");
  return (
    <Card class="w-full max-w-sm">
      <Card.Header>
        <Card.Title>Workshop, five seats</Card.Title>
        <Card.Description>Thursday, 10:00 to 16:00</Card.Description>
      </Card.Header>
      <Card.Content>
        <form
          class="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            sent.set(`Booked with ${new FormData(event.currentTarget).get("promo") || "no code"}`);
          }}
        >
          <PromoCode
            name="promo"
            labels={{ add: "Add a team code" }}
            onApply={(code) => CODES[code] ?? { status: "refused", reason: "We do not know this code. Try TEAM5." }}
          />
          <Button type="submit" fullWidth>
            Book
          </Button>
          <p id="sent" role="status" class="min-h-5 text-center text-sm text-muted">
            {sent()}
          </p>
        </form>
      </Card.Content>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Booking />
    </div>
  );
}
