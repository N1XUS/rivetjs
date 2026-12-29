import { Icon } from "@rivetjs/kit/icon";
import { Card } from "@rivetjs/ui/card";
import { DeliveryPicker, type DeliveryWay } from "@rivetjs/ui/delivery-picker";
import { MapPin, Store, TrainFront } from "lucide";

export const head = { title: "DeliveryPicker: Custom option" };

// #region demo
const PLACES = {
  corner: { icon: Store, walk: "4 min walk", hours: "until 22:00" },
  station: { icon: TrainFront, walk: "9 min walk", hours: "day and night" },
};
const ways: DeliveryWay[] = [
  {
    id: "shop",
    label: "Pick up",
    days: [
      { date: "2026-12-28", price: 190 },
      { date: "2026-12-29", price: 190, full: ["corner"] },
      { date: "2026-12-30", price: 90 },
      { date: "2026-12-31", price: 290 },
    ],
    options: [
      { id: "corner", label: "Corner shop" },
      { id: "station", label: "Station" },
    ],
  },
];

export function Places() {
  return (
    <Card class="w-full max-w-sm">
      <DeliveryPicker currency="EUR" ways={ways}>
        <DeliveryPicker.Days />
        <DeliveryPicker.Options class="grid-cols-1">
          {(option) => (
            <DeliveryPicker.Option class="grid-cols-[auto_1fr_auto] items-center justify-items-start gap-3 px-4 text-start" option={option()}>
              {({ id, isFull, defaultChildren }) => {
                const place = PLACES[id() as keyof typeof PLACES];
                return (
                  <>
                    <Icon class="size-6" icon={place.icon} />
                    <span class="grid">
                      {isFull() ? defaultChildren() : <DeliveryPicker.OptionName />}
                      {!isFull() && (
                        <span class="text-xs font-normal text-muted">
                          {place.walk}, {place.hours}
                        </span>
                      )}
                    </span>
                    <a class="grid size-11 place-items-center rounded-full text-muted" href="#map" aria-label="Show on the map">
                      <Icon class="pointer-events-none size-5" icon={MapPin} />
                    </a>
                  </>
                );
              }}
            </DeliveryPicker.Option>
          )}
        </DeliveryPicker.Options>
        <DeliveryPicker.Summary />
      </DeliveryPicker>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Places />
    </div>
  );
}
