import { springValue } from "@rivetjs/cdk/gestures";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { HomePlan } from "@rivetjs/ui/home-plan";
import { Bot, Droplet } from "lucide";

import { HOME } from "../home.ts";

export const head = { title: "HomePlan: Markers" };

// #region demo
/** Its way through the open passages, in the units of the plan. */
const STOPS = [
  { name: "Kitchen", at: [232, 60] },
  { name: "Living room", at: [173, 70] },
  { name: "Hall", at: [173, 188] },
  { name: "Bedroom", at: [110, 188] },
] as const;
/** 1.5 is half way from the second stop to the third. */
const placeAt = (stops: number): readonly [number, number] => {
  const way = Math.min(STOPS.length - 1, Math.max(0, stops));
  const [from, to] = [STOPS[Math.floor(way)]!.at, STOPS[Math.ceil(way)]!.at];
  return [from[0] + (to[0] - from[0]) * (way % 1), from[1] + (to[1] - from[1]) * (way % 1)];
};

export function Robot() {
  const stop = signal(0);
  const at = signal(placeAt(0));
  const hasLeak = signal(true);
  const drive = springValue(0, { precision: 0.01, draw: (way) => at.set(placeAt(way)) });
  const next = () => {
    stop.set((stop() + 1) % STOPS.length);
    drive.to(stop(), { stiffness: 30, damping: 12 });
  };
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <HomePlan plan={HOME} states={{ pendant: { value: 0.6 }, bath: { value: 0.8 } }}>
        <HomePlan.Rooms />
        <HomePlan.Marker at={at()} class="rounded-full bg-accent p-1.5 text-accent-foreground">
          <Icon icon={Bot} size={16} />
        </HomePlan.Marker>
        {hasLeak() ? (
          <HomePlan.Marker at={[336, 218]} height={12}>
            <Button id="leak" isIconOnly size="sm" variant="danger" aria-label="Water in the bathroom. Turn the water off" onPress={() => hasLeak.set(false)}>
              <Icon icon={Droplet} />
            </Button>
          </HomePlan.Marker>
        ) : null}
        <HomePlan.BackButton />
        <HomePlan.Controls />
      </HomePlan>
      <div class="flex items-center justify-between">
        <span id="robot">Robot: {STOPS[stop()]!.name}</span>
        <Button id="next" size="sm" variant="secondary" onPress={next}>
          Next room
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Robot />
    </div>
  );
}
