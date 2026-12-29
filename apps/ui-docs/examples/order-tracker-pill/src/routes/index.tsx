import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { LivePill } from "@rivetjs/ui/live-pill";
import { OrderTracker } from "@rivetjs/ui/order-tracker";
import type { OrderWindow } from "@rivetjs/ui/order-tracker";
import { TextSwap } from "@rivetjs/ui/text-swap";
import { Check, Package } from "lucide";

import shirt from "../../../_assets/shop-shirt.jpg?image";
import tote from "../../../_assets/shop-tote.jpg?image";

export const head = { title: "OrderTracker: Inside a LivePill" };

// #region demo
const at = (time: string) => `2026-12-29T${time}:00+01:00`;
const COURSE: { id: string; title: string; left: string; window: OrderWindow; note: { time: string; text: string } }[] = [
  { id: "sent", title: "On the way", left: "2 to 5 h", window: [at("12:35"), at("15:55")], note: { time: at("10:10"), text: "Left the warehouse" } },
  { id: "near", title: "Nearby", left: "25 min", window: [at("13:35"), at("14:30")], note: { time: at("13:10"), text: "In the van with Jonas" } },
  { id: "home", title: "At your door", left: "14:05", window: [at("14:05"), at("14:05")], note: { time: at("14:05"), text: "Handed over" } },
];

export function Pill() {
  const scene = signal("small");
  const step = signal(0);
  const now = () => COURSE[step()]!;
  return (
    <div class="flex w-full max-w-sm flex-col items-center justify-between gap-6 self-stretch">
      <LivePill id="order" aria-label="Your order" scene={scene}>
        <LivePill.Part pull={{ from: "small", to: "open" }}>
          <LivePill.Scene name="small" label="Your order" pressLabel="Show the order" to="open" class="pe-4">
            <LivePill.Item name="icon" class="grid size-7 place-items-center rounded-full bg-accent text-accent-foreground">
              {now().id === "home" ? <Icon icon={Check} size={16} /> : <Icon icon={Package} size={16} />}
            </LivePill.Item>
            <LivePill.Item name="title" class="font-medium">
              <TextSwap animation="status">{now().title}</TextSwap>
            </LivePill.Item>
            <LivePill.Item name="left" dir="auto" class="text-muted tabular-nums">
              <TextSwap animation="roll">{now().left}</TextSwap>
            </LivePill.Item>
          </LivePill.Scene>
          <LivePill.Scene name="open" label="Your order, open" pressLabel="Hide the order" to="small" class="w-88 p-5">
            <OrderTracker
              class="w-full"
              steps={[
                { id: "packed", label: "Packed" },
                { id: "sent", label: "Sent" },
                { id: "near", label: "Nearby" },
                { id: "home", label: "Home" },
              ]}
              step={now().id}
              title={now().title}
              window={now().window}
              promised={[at("12:00"), at("17:00")]}
              notes={COURSE.slice(0, step() + 1)
                .map((each) => each.note)
                .reverse()}
              timeZone="Europe/Berlin"
              locale="en-GB"
            >
              <OrderTracker.Header />
              <OrderTracker.Road>
                <img src={shirt.src} alt="" />
                <img src={tote.src} alt="" />
              </OrderTracker.Road>
              <OrderTracker.Window />
              <OrderTracker.Notes />
            </OrderTracker>
          </LivePill.Scene>
        </LivePill.Part>
      </LivePill>
      <Button id="step" variant="secondary" onPress={() => step.set((step() + 1) % COURSE.length)}>
        {step() === COURSE.length - 1 ? "Start again" : "Next step"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4">
      <Pill />
    </div>
  );
}
