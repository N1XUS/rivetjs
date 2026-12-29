import { DeliveryPicker, type DeliveryWay } from "@rivetjs/ui/delivery-picker";

export const head = { title: "DeliveryPicker: Tailwind CSS" };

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

export function CustomStyles() {
  return (
    <DeliveryPicker
      class="w-full max-w-sm [--delivery-color:var(--success)] [--delivery-gap:4px] [--delivery-height:56px] [--delivery-radius:8px]"
      currency="EUR"
      defaultValue={{ date: "2026-12-30" }}
      ways={ways}
    >
      <DeliveryPicker.Days />
      <DeliveryPicker.Options />
      <DeliveryPicker.Summary class="border-t border-separator pt-2" />
    </DeliveryPicker>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
