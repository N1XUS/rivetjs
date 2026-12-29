import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Card } from "@rivetjs/ui/card";
import { PullToRefresh } from "@rivetjs/ui/pull-to-refresh";
import { Cloud, CloudRain, CloudSun, Sun } from "lucide";

export const head = { title: "PullToRefresh: Whole page, own indicator" };

// #region demo
const HOURS = [
  { time: "14:00", degrees: 19, icon: Sun, sky: "Clear" },
  { time: "15:00", degrees: 20, icon: Sun, sky: "Clear" },
  { time: "16:00", degrees: 19, icon: CloudSun, sky: "Some clouds" },
  { time: "17:00", degrees: 17, icon: Cloud, sky: "Cloudy" },
  { time: "18:00", degrees: 15, icon: CloudRain, sky: "Light rain" },
  { time: "19:00", degrees: 14, icon: CloudRain, sky: "Rain" },
  { time: "20:00", degrees: 13, icon: Cloud, sky: "Cloudy" },
];

export function Weather() {
  const degrees = signal(18);
  const updated = signal("Updated 20 minutes ago");
  const refresh = async () => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    degrees.set(degrees() === 18 ? 21 : 18);
    updated.set("Updated just now");
  };
  return (
    <PullToRefresh
      id="weather"
      class="min-h-dvh"
      onRefresh={refresh}
      indicator={
        // Half a turn on the way down, then round and round.
        <span class="rotate-[calc(var(--pull-progress,0)*180deg)] text-warning">
          <Icon icon={Sun} class="size-7 in-data-refreshing:animate-spin motion-reduce:animate-none" />
        </span>
      }
    >
      <main class="mx-auto flex max-w-sm flex-col gap-4 p-6">
        <div id="weather-now" class="py-4 text-center">
          <h2 class="text-lg font-semibold">Bergen</h2>
          <p dir="ltr" class="text-5xl font-semibold tabular-nums">
            <AnimatedNumber value={degrees()} />°
          </p>
          <p id="weather-time" class="text-sm text-muted">
            {updated}
          </p>
        </div>
        <Card>
          <Card.Content>
            <ul>
              <For each={HOURS} by={(hour) => hour.time}>
                {(hour) => (
                  <li class="flex items-center gap-3 border-b border-separator py-3 text-sm last:border-0">
                    <time class="w-12 text-muted tabular-nums">{hour().time}</time>
                    <Icon icon={hour().icon} class="size-5" />
                    <span class="flex-1">{hour().sky}</span>
                    <span dir="ltr" class="tabular-nums">
                      {hour().degrees}°
                    </span>
                  </li>
                )}
              </For>
            </ul>
          </Card.Content>
        </Card>
      </main>
    </PullToRefresh>
  );
}
// #endregion

export default function Demo() {
  return <Weather />;
}
