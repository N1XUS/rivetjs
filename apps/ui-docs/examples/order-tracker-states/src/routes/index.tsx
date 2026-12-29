import { OrderTracker } from "@rivetjs/ui/order-tracker";
import type { OrderTrackerProps, OrderWindow } from "@rivetjs/ui/order-tracker";

export const head = { title: "OrderTracker: Late, nobody home, delivered" };

// #region demo
const at = (time: string) => `2026-12-29T${time}:00+01:00`;
const promised: OrderWindow = [at("12:00"), at("17:00")];

const Order = (props: Omit<OrderTrackerProps, "steps" | "timeZone"> & { last?: string }) => (
  <OrderTracker
    id={props.id}
    steps={[
      { id: "packed", label: "Packed" },
      { id: "sent", label: "Sent" },
      { id: "home", label: props.last ?? "Home" },
    ]}
    step={props.step}
    status={props.status}
    title={props.title}
    detail={props.detail}
    window={props.window}
    promised={promised}
    timeZone="Europe/Berlin"
  >
    <OrderTracker.Header />
    <OrderTracker.Road />
    {props.window && <OrderTracker.Window />}
  </OrderTracker>
);

export function States() {
  return (
    <div class="grid w-full max-w-sm gap-10">
      <Order id="late" step="sent" status="late" title="On the way" detail={(window) => `Now ${window}, traffic`} window={[at("15:10"), at("17:40")]} />
      <Order id="failed" step="home" last="Shop" status="failed" title="Nobody was home" detail="Kept at Corner shop until Saturday" window={null} />
      <Order id="delivered" step="home" title="At your door" detail={(time) => `${time}, by the blue planter`} window={[at("14:05"), at("14:05")]} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <States />
    </div>
  );
}
