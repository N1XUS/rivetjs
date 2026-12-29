import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { OrderTracker } from "@rivetjs/ui/order-tracker";
import type { OrderNote, OrderStatus, OrderWindow } from "@rivetjs/ui/order-tracker";
import { CalendarDays } from "lucide";

import shirt from "../../../_assets/shop-shirt.jpg?image";
import tote from "../../../_assets/shop-tote.jpg?image";

export const head = { title: "OrderTracker: From the shelf to the door" };

// #region demo
const STEPS = ["packed", "sent", "near", "home"] as const;
const at = (time: string, day = 29) => `2026-12-${day}T${time}:00+01:00`;
const PROMISED: OrderWindow = [at("12:00"), at("17:00")];

/** What is known after each step: in an app this comes from the server. */
const COURSE: { title: string; window: OrderWindow; more?: string; note: OrderNote }[] = [
  { title: "Packing your order", window: PROMISED, note: { time: at("20:31", 28), text: "Paid with the card ending 7702" } },
  { title: "Packed", window: PROMISED, note: { time: at("21:12", 28), text: "Packed in one parcel" } },
  { title: "On the way", window: [at("12:35"), at("15:55")], note: { time: at("07:10"), text: "Left the warehouse" } },
  { title: "Nearby", window: [at("13:35"), at("14:30")], more: "4 stops before you", note: { time: at("13:10"), text: "In the van with Jonas" } },
  { title: "At your door", window: [at("14:05"), at("14:05")], more: "by the blue planter", note: { time: at("14:05"), text: "Handed over" } },
];
const later = ([from, to]: OrderWindow): OrderWindow => [Date.parse(String(from)) + 40 * 60_000, Date.parse(String(to)) + 40 * 60_000];

export function Order() {
  const step = signal(0);
  const status = signal<OrderStatus>("onTime");
  const notes = signal<OrderNote[]>([COURSE[0]!.note, { time: at("20:30", 28), text: "Order 4417 received" }]);
  const now = () => COURSE[step()]!;
  const isFailed = () => status() === "failed";
  const tell = (note: OrderNote) => notes.set([note, ...notes()]);
  const next = () => {
    step.set(step() + 1);
    tell(now().note);
  };
  const beLate = () => {
    status.set("late");
    tell({ time: at("13:15"), text: "40 minutes later, traffic", isProblem: true });
  };
  const missYou = () => {
    status.set("failed");
    tell({ time: at("14:45"), text: "Nobody home, now at the shop", isProblem: true });
  };
  const tryAgain = () => {
    status.set("onTime");
    step.set(2);
    tell({ time: at("16:05"), text: "New try today" });
  };
  const detail = (window: string) => {
    if (isFailed()) return "Kept at Corner shop until Saturday";
    if (status() === "late") return `Now ${window}, traffic`;
    return now().more ? `${window}, ${now().more}` : `Tuesday, ${window}`;
  };
  return (
    <Card class="w-full max-w-sm gap-5">
      <OrderTracker
        steps={[
          { id: "packed", label: "Packed" },
          { id: "sent", label: "Sent" },
          { id: "near", label: "Nearby" },
          { id: "home", label: isFailed() ? "Shop" : "Home" },
        ]}
        step={isFailed() ? "home" : (STEPS[step() - 1] ?? null)}
        status={status()}
        title={isFailed() ? "Nobody was home" : now().title}
        detail={detail}
        window={status() === "onTime" ? now().window : later(now().window)}
        promised={PROMISED}
        notes={notes()}
        timeZone="Europe/Berlin"
      >
        <OrderTracker.Header />
        <OrderTracker.Road>
          <img src={shirt.src} alt="" />
          <img src={tote.src} alt="" />
        </OrderTracker.Road>
        <OrderTracker.Window />
        <OrderTracker.Notes />
      </OrderTracker>
      {isFailed() ? (
        <Button id="again" variant="secondary" fullWidth onPress={tryAgain}>
          <Icon icon={CalendarDays} /> Pick a new day
        </Button>
      ) : (
        <div class="flex flex-wrap gap-2">
          <Button id="next" size="sm" isDisabled={step() === 4} onPress={next}>
            Next step
          </Button>
          <Button id="late" size="sm" variant="secondary" isDisabled={step() !== 3 || status() !== "onTime"} onPress={beLate}>
            Traffic
          </Button>
          <Button id="nobody" size="sm" variant="secondary" isDisabled={step() !== 3} onPress={missYou}>
            Nobody home
          </Button>
        </div>
      )}
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Order />
    </div>
  );
}
