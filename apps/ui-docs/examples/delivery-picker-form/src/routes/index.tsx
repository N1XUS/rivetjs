import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { DeliveryPicker } from "@rivetjs/ui/delivery-picker";

export const head = { title: "DeliveryPicker: In a form" };

// #region demo
const ways = [
  {
    id: "door",
    label: "To the door",
    days: ["28", "29", "30", "31"].map((day) => ({ date: `2026-12-${day}`, price: 390 })),
    options: [
      { id: "day", label: "9 to 18" },
      { id: "evening", label: "18 to 21", extra: 200 },
    ],
  },
];

export function Checkout() {
  const sent = signal("");
  const send = (event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
    event.preventDefault();
    sent.set(new URLSearchParams(new FormData(event.currentTarget) as unknown as Record<string, string>).toString());
  };
  return (
    <Card class="w-full max-w-sm">
      <form class="flex flex-col gap-5" onSubmit={send}>
        <DeliveryPicker name="delivery" ways={ways} currency="EUR" />
        <Button id="send" type="submit" fullWidth>
          Go on
        </Button>
        <output id="sent" class="min-h-8 text-xs wrap-anywhere text-muted">
          {sent() || "What the form sends shows up here."}
        </output>
      </form>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Checkout />
    </div>
  );
}
