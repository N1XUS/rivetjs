import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { DeliveryPicker } from "@rivetjs/ui/delivery-picker";
import type { DeliveryWay } from "@rivetjs/ui/delivery-picker";

export const head = { title: "DeliveryPicker: Until it is free" };

// #region demo
const ways: DeliveryWay[] = [
  {
    id: "door",
    label: "To the door",
    days: [
      { date: "2026-12-24", price: 990, full: ["morning", "noon"] },
      { date: "2026-12-25", price: 0, isClosed: true },
      { date: "2026-12-26", price: 690 },
      { date: "2026-12-27", price: 0, isClosed: true },
      { date: "2026-12-28", price: 490, full: ["morning"] },
      { date: "2026-12-29", price: 290 },
      { date: "2026-12-30", price: 390 },
    ],
    options: [
      { id: "morning", label: "8 to 12" },
      { id: "noon", label: "12 to 17" },
      { id: "evening", label: "18 to 21", extra: 200 },
    ],
  },
  {
    id: "shop",
    label: "Pick up",
    days: [
      { date: "2026-12-24", price: 390 },
      { date: "2026-12-26", price: 190 },
      { date: "2026-12-28", price: 190 },
      { date: "2026-12-29", price: 190 },
      { date: "2026-12-30", price: 190 },
    ],
    options: [
      { id: "corner", label: "Corner shop", detail: "4 min walk" },
      { id: "station", label: "Station", detail: "9 min walk" },
      { id: "post", label: "Post office", detail: "15 min walk" },
    ],
  },
];

export function Delivery() {
  const hasMug = signal(false);
  return (
    <Card class="w-full max-w-sm gap-5">
      <DeliveryPicker
        ways={ways}
        defaultValue={{ way: "door", date: "2026-12-29", option: "noon" }}
        currency="EUR"
        goal={12000}
        spent={hasMug() ? 12600 : 10800}
      />
      <Button id="mug" variant="secondary" fullWidth onPress={() => hasMug.set(!hasMug())}>
        {hasMug() ? "Take the mug out" : "Add a mug, €18"}
      </Button>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Delivery />
    </div>
  );
}
