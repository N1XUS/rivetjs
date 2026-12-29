import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Button } from "@rivetjs/ui/button";
import { LivePill } from "@rivetjs/ui/live-pill";
import { ProgressBar } from "@rivetjs/ui/progress-bar";
import { Bike, Check, CookingPot, DoorOpen, ShoppingBag } from "lucide";

import courierImage from "../assets/avatar-person-5.jpg?image";

export const head = { title: "LivePill: Delivery" };

// #region demo
/** The scenes of an order and how long each one stays, in ms. A real app sets the scene from its server events. */
const COURSE: [scene: string, stays: number][] = [
  ["placed", 1800],
  ["cooking", 2000],
  ["riding", 3600],
  ["near", 2000],
  ["door", 0],
];

export function Delivery() {
  const scene = signal("ready");
  const minutes = signal(12);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const follow = (step: number) => {
    const [name, stays] = COURSE[step]!;
    scene.set(name);
    if (name === "riding") ride();
    else if (stays) timer = setTimeout(() => follow(step + 1), stays);
  };
  const ride = () => {
    if (minutes() <= 2) return follow(3);
    timer = setTimeout(() => {
      minutes.set(minutes() - 2);
      ride();
    }, 700);
  };
  const order = () => {
    clearTimeout(timer);
    minutes.set(12);
    follow(0);
  };
  onCleanup(() => clearTimeout(timer));

  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-6">
      <div class="h-40 w-full">
        <LivePill id="order" aria-label="Your order" scene={scene()} onSceneChange={(next) => scene.set(next)}>
          <LivePill.Part>
            <LivePill.Scene name="ready" class="px-4">
              <LivePill.Item name="icon">
                <Icon icon={ShoppingBag} size={16} />
              </LivePill.Item>
              <LivePill.Item name="what">Two bowls of ramen</LivePill.Item>
            </LivePill.Scene>

            <LivePill.Scene name="placed" label="Order placed" class="pr-4">
              <LivePill.Item name="icon" class="grid size-7 place-items-center rounded-full bg-success-strong text-success-strong-foreground">
                <Icon icon={Check} size={16} />
              </LivePill.Item>
              <LivePill.Item name="what">Order placed</LivePill.Item>
            </LivePill.Scene>

            <LivePill.Scene name="cooking" label="The kitchen is cooking" class="w-72 gap-3 p-3 pe-4">
              <LivePill.Item name="icon" class="grid size-11 place-items-center rounded-full bg-warning text-warning-foreground">
                <Icon icon={CookingPot} size={20} />
              </LivePill.Item>
              <div class="flex-1">
                <LivePill.Item name="what" class="font-medium">
                  In the kitchen
                </LivePill.Item>
                <LivePill.Item name="detail" class="text-muted">
                  Noodle Corner
                </LivePill.Item>
              </div>
              <LivePill.Item name="time" class="text-muted">
                {minutes()} min
              </LivePill.Item>
            </LivePill.Scene>

            <LivePill.Scene name="riding" label="Kenji is on the way" class="w-80 flex-col items-stretch gap-4 p-5">
              <div class="flex items-center gap-3">
                <LivePill.Item name="courier" class="size-11 overflow-hidden rounded-full">
                  <img src={courierImage.src} alt="" class="size-full object-cover" />
                </LivePill.Item>
                <div class="flex-1">
                  <LivePill.Item name="what" class="font-medium">
                    Kenji is on the way
                  </LivePill.Item>
                  <LivePill.Item name="detail" class="text-muted">
                    Two bowls of ramen
                  </LivePill.Item>
                </div>
                <LivePill.Item name="time" class="text-2xl leading-8 font-semibold">
                  <AnimatedNumber value={minutes()} suffix="min" />
                </LivePill.Item>
              </div>
              <div class="flex items-center gap-3">
                <LivePill.Item name="icon" class="text-warning">
                  <Icon icon={Bike} size={20} />
                </LivePill.Item>
                <LivePill.Item name="way" class="flex-1">
                  <ProgressBar aria-label="Way to your door" color="warning" size="sm" value={12 - minutes()} maxValue={12}>
                    <ProgressBar.Track>
                      <ProgressBar.Fill />
                    </ProgressBar.Track>
                  </ProgressBar>
                </LivePill.Item>
              </div>
            </LivePill.Scene>

            <LivePill.Scene name="near" label="Kenji is around the corner" class="pr-4">
              <LivePill.Item name="courier" class="size-7 overflow-hidden rounded-full">
                <img src={courierImage.src} alt="" class="size-full object-cover" />
              </LivePill.Item>
              <LivePill.Item name="what">Around the corner</LivePill.Item>
              <LivePill.Item name="icon" class="text-warning">
                <Icon icon={Bike} size={16} />
              </LivePill.Item>
            </LivePill.Scene>

            <LivePill.Scene name="door" label="Kenji is at your door" class="w-80 p-3">
              <LivePill.Item name="courier" class="size-11 overflow-hidden rounded-full">
                <img src={courierImage.src} alt="" class="size-full object-cover" />
              </LivePill.Item>
              <LivePill.Item name="what" class="flex-1 font-medium">
                Kenji is at your door
              </LivePill.Item>
              <LivePill.Action name="icon" color="success" icon={<Icon icon={DoorOpen} />} aria-label="I am coming" to="done" />
            </LivePill.Scene>

            <LivePill.Scene name="done" label="Delivered" class="pr-4">
              <LivePill.Item name="icon" class="grid size-7 place-items-center rounded-full bg-success-strong text-success-strong-foreground">
                <Icon icon={Check} size={16} />
              </LivePill.Item>
              <LivePill.Item name="what">Enjoy your meal</LivePill.Item>
            </LivePill.Scene>
          </LivePill.Part>
        </LivePill>
      </div>
      <Button id="order-start" onPress={order}>
        {scene() === "ready" ? "Place the order" : "Order again"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Delivery />
    </div>
  );
}
