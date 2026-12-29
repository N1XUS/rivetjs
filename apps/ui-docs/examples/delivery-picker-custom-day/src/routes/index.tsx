import { Icon } from "@rivetjs/kit/icon";
import { DeliveryPicker, type DeliveryWay, useDeliveryPicker } from "@rivetjs/ui/delivery-picker";
import { Leaf } from "lucide";

export const head = { title: "DeliveryPicker: Custom day" };

// #region demo
const ways: DeliveryWay[] = [
  {
    id: "door",
    label: "To the door",
    days: [
      { date: "2026-12-28", price: 690 },
      { date: "2026-12-29", price: 490 },
      { date: "2026-12-30", price: 290 },
      { date: "2026-12-31", price: 890 },
      { date: "2027-01-01", price: 0, isClosed: true },
      { date: "2027-01-02", price: 390 },
    ],
    options: [
      { id: "noon", label: "12 to 17" },
      { id: "evening", label: "18 to 21", extra: 200 },
    ],
  },
];
const GREEN = ["2026-12-30", "2027-01-02"];
const TODAY = "2026-12-28";

function Note() {
  const { value } = useDeliveryPicker();
  return (
    <p id="green" class="text-sm text-muted">
      {GREEN.includes(value()?.date ?? "") ? "Greener day: the van is in your street anyway." : "Days with a leaf are greener."}
    </p>
  );
}

export function Green() {
  return (
    <DeliveryPicker class="w-full max-w-sm" currency="EUR" formatDay={(date, part) => (date === TODAY && part !== "number" ? "Today" : undefined)} ways={ways}>
      <DeliveryPicker.Days>
        {(day) => (
          <DeliveryPicker.Day day={day()}>
            {({ date, defaultChildren }) => (
              <>
                {defaultChildren()}
                {GREEN.includes(date()) && <Icon class="absolute bottom-15 size-4 text-success-soft-foreground" icon={Leaf} />}
              </>
            )}
          </DeliveryPicker.Day>
        )}
      </DeliveryPicker.Days>
      <Note />
      <DeliveryPicker.Summary />
    </DeliveryPicker>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Green />
    </div>
  );
}
