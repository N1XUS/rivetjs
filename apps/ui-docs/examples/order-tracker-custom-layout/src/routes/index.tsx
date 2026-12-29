import { signal } from "@rivetjs/reactivity";
import { Avatar } from "@rivetjs/ui/avatar";
import { Button } from "@rivetjs/ui/button";
import { Link } from "@rivetjs/ui/link";
import { OrderTracker, useOrderTracker } from "@rivetjs/ui/order-tracker";
import type { OrderNote } from "@rivetjs/ui/order-tracker";

import jonas from "../../../_assets/avatar-person-3.jpg?image";
import door from "../../../_assets/shop-tote.jpg?image";

export const head = { title: "OrderTracker: Custom layout" };

// #region demo
const at = (time: string) => `2026-12-29T${time}:00+01:00`;
const left: OrderNote = { time: at("12:20"), text: "In the van" };
const delivered: OrderNote = { id: "door", time: at("14:05"), text: "Left by the blue planter" };

function Courier() {
  const order = useOrderTracker();
  return (
    <div id="courier" class="flex items-center gap-3 rounded-2xl bg-default p-3 text-sm">
      <Avatar size="sm">
        <Avatar.Image src={jonas.src} alt="" />
        <Avatar.Fallback>J</Avatar.Fallback>
      </Avatar>
      {order.parcel() === "delivered" ? "Jonas was here" : `Jonas brings it before ${order.to()}`}
    </div>
  );
}

export function Order() {
  const isDone = signal(false);
  return (
    <div class="grid w-full max-w-sm gap-5">
      <OrderTracker
        steps={[
          { id: "packed", label: "Packed" },
          { id: "van", label: "In the van" },
          { id: "home", label: "Home" },
        ]}
        step={isDone() ? "home" : "van"}
        title={isDone() ? "At your door" : "On the way"}
        window={isDone() ? [at("14:05"), at("14:05")] : [at("12:35"), at("15:55")]}
        notes={isDone() ? [delivered, left] : [left]}
        timeZone="Europe/Berlin"
      >
        <OrderTracker.Header class="flex-row items-baseline justify-between">
          <OrderTracker.Title level={2} />
          <Link href="#4417">Order 4417</Link>
        </OrderTracker.Header>
        <OrderTracker.Road />
        <Courier />
        <OrderTracker.Notes count={2}>
          {(note) => (
            <OrderTracker.Note note={note()}>
              {({ id, defaultChildren }) => (
                <>
                  {defaultChildren()}
                  {id() === "door" && <img src={door.src} alt="The tote bag" class="col-start-2 mt-1 h-24 rounded-xl object-cover" />}
                </>
              )}
            </OrderTracker.Note>
          )}
        </OrderTracker.Notes>
      </OrderTracker>
      <Button id="deliver" variant="secondary" fullWidth onPress={() => isDone.set(!isDone())}>
        {isDone() ? "Back on the road" : "Deliver it"}
      </Button>
    </div>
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
