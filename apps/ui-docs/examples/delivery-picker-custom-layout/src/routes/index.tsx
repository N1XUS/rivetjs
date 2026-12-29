import { formatMoney } from "@rivetjs/cdk/money";
import { Icon } from "@rivetjs/kit/icon";
import { Card } from "@rivetjs/ui/card";
import { DeliveryPicker, type DeliveryWay } from "@rivetjs/ui/delivery-picker";
import { Store, Truck } from "lucide";

export const head = { title: "DeliveryPicker: Custom layout" };

// #region demo
const GOODS = 8800;
const days = [290, 490, 390, 690].map((price, i) => ({ date: `2026-12-${28 + i}`, price }));
const ways: DeliveryWay[] = [
  { id: "door", label: "Delivery", days },
  { id: "shop", label: "Pick up", days: days.map((day) => ({ ...day, price: 190 })) },
];

export function Checkout() {
  return (
    <Card class="w-full max-w-sm">
      <DeliveryPicker currency="EUR" goal={10000} spent={GOODS} ways={ways}>
        <DeliveryPicker.Summary class="items-start">
          {({ price, summary }) => (
            <>
              <span class="text-sm text-muted">{summary()}</span>
              <span id="total" class="text-2xl font-semibold tabular-nums">
                {formatMoney(GOODS + price(), { currency: "EUR" })}
              </span>
            </>
          )}
        </DeliveryPicker.Summary>
        <DeliveryPicker.Ways>
          {(way) => (
            <span class="flex items-center gap-2">
              <Icon class="size-4" icon={way().id === "door" ? Truck : Store} />
              {way().label}
            </span>
          )}
        </DeliveryPicker.Ways>
        <DeliveryPicker.Days />
        <DeliveryPicker.Goal>
          <DeliveryPicker.GoalBar />
          <div class="flex items-center justify-between gap-3">
            <DeliveryPicker.GoalText class="font-normal text-muted" />
            <a class="text-sm underline" href="#ideas">
              Small things
            </a>
          </div>
        </DeliveryPicker.Goal>
      </DeliveryPicker>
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
