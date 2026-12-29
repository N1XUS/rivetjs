import { Card } from "@rivetjs/ui/card";
import { DeliveryPicker } from "@rivetjs/ui/delivery-picker";
import type { DeliveryDay } from "@rivetjs/ui/delivery-picker";

export const head = { title: "DeliveryPicker: Two weeks" };

// #region demo
/** Two weeks from January 4. Nothing on Sundays, dear on Saturdays, cheaper later. */
const days: DeliveryDay[] = Array.from({ length: 14 }, (_, i) => ({
  date: `2027-01-${String(i + 4).padStart(2, "0")}`,
  price: i % 7 === 5 ? 1290 : 990 - Math.min(i, 9) * 70,
  isClosed: i % 7 === 6,
}));

export function Weeks() {
  return (
    <Card class="w-full max-w-sm">
      <DeliveryPicker
        ways={[
          {
            id: "door",
            label: "To the door",
            days,
            options: [
              { id: "morning", label: "8 to 12" },
              { id: "noon", label: "12 to 17" },
            ],
          },
        ]}
        defaultValue={{ date: "2027-01-06" }}
        currency="EUR"
      />
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Weeks />
    </div>
  );
}
