import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { OrderTracker } from "@rivetjs/ui/order-tracker";
import { Bike, ChefHat, House, Receipt } from "lucide";

export const head = { title: "OrderTracker: Custom parcel, stops and times" };

// #region demo
const steps = [
  { id: "taken", label: "Order taken", icon: Receipt },
  { id: "kitchen", label: "In the kitchen", icon: ChefHat },
  { id: "bike", label: "On the bike", icon: Bike },
  { id: "home", label: "Home", icon: House },
];
const titles = ["Order taken", "In the kitchen", "The food is on its way", "Enjoy your meal"];
/** The time of the server, sent with the page. */
const now = Date.parse("2026-12-29T19:00:00+01:00");
const minutes = (time: Date) => `in ${Math.round((time.getTime() - now) / 60_000)} min`;

export function Food() {
  const step = signal(1);
  const comes = () => now + [35, 25, 10, 0][step()]! * 60_000;
  return (
    <div class="grid w-full max-w-sm gap-6">
      <OrderTracker steps={steps} step={steps[step()]!.id} title={titles[step()]!} window={[comes(), comes()]} timeZone="Europe/Berlin" formatTime={minutes}>
        <OrderTracker.Header />
        <OrderTracker.Road
          stops={(_, index) => (
            <OrderTracker.Stop index={index}>
              {({ isReached, label }) => (
                <span class={isReached() ? "text-accent" : "text-muted"}>
                  <Icon icon={steps[index]!.icon} size={18} />
                  <span class="sr-only">{label()}</span>
                </span>
              )}
            </OrderTracker.Stop>
          )}
        >
          <OrderTracker.Parcel class="rounded-full bg-accent text-accent-foreground">
            <Icon icon={Bike} size={26} />
          </OrderTracker.Parcel>
        </OrderTracker.Road>
      </OrderTracker>
      <Button id="next" variant="secondary" fullWidth onPress={() => step.set((step() + 1) % steps.length)}>
        {step() === steps.length - 1 ? "Order again" : "Next step"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Food />
    </div>
  );
}
