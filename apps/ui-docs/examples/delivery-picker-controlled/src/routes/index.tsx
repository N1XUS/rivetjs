import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { DeliveryPicker, type DeliveryValue, type DeliveryWay } from "@rivetjs/ui/delivery-picker";
import { Switch } from "@rivetjs/ui/switch";

export const head = { title: "DeliveryPicker: Controlled" };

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

export function Checkout() {
  const choice = signal<DeliveryValue>({ way: "door", date: "2026-12-28", option: "noon" });
  const isMember = signal(false);
  return (
    <div class="grid w-full max-w-sm gap-5">
      <DeliveryPicker currency="EUR" isFree={isMember()} value={choice} ways={ways} />
      <div class="flex flex-wrap items-center justify-between gap-3">
        <Button id="cheap" size="sm" variant="secondary" onPress={() => choice.set({ ...choice(), date: "2026-12-30" })}>
          Cheapest day
        </Button>
        <Switch isSelected={isMember}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            Member
          </Switch.Content>
        </Switch>
      </div>
      <p id="choice" class="text-sm text-muted tabular-nums">
        {choice().date}, {choice().option}
      </p>
    </div>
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
