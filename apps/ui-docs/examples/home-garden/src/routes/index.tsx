import { runWatering } from "@rivetjs/cdk/watering";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { RoverMap, type RoverRobot } from "@rivetjs/ui/rover-map";
import { WateringZones, type WateringProgress, type WateringSettings, type WateringZone } from "@rivetjs/ui/watering-zones";

import { HOME } from "../home.ts";
import { playRobot } from "../robot.ts";

export const head = { title: "A garden" };

// #region demo
const ZONES: readonly WateringZone[] = [
  { id: "front", name: "Front lawn", minutes: 8, pressure: 2.6 },
  { id: "back", name: "Back lawn", minutes: 8, pressure: 2.6 },
];

/** The mower waits while the grass gets water. */
export function Garden() {
  const zones = signal(ZONES);
  const settings = signal<WateringSettings>({ gap: 1, season: 1, pump: { stopAt: 2.2, goAt: 3, rest: 5 } });
  const progress = signal<WateringProgress | undefined>(undefined);
  const mower = signal<RoverRobot>({ id: "mower", name: "Mower", place: "garden", state: "idle", dock: [-34, 320], order: ["front"], left: 9 });
  const play = playRobot(
    HOME,
    () => untrack(mower),
    (next) => mower.set(next),
  );

  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => clearInterval(timer);
  onCleanup(() => {
    stop();
    play.stop();
  });
  const water = () => {
    if (untrack(mower).state === "run") play.dock();
    stop();
    if (untrack(progress)?.state !== "stopped") progress.set(undefined);
    timer = setInterval(() => {
      const next = untrack(() => runWatering({ zones: zones(), settings: settings(), progress: progress() }, 0.25));
      progress.set(next);
      if (next.state === "done" || next.state === "failed") stop();
    }, 250);
  };
  const isWet = () => /water|pause|rest/.test(progress()?.state ?? "");

  return (
    <div class="grid w-full max-w-4xl items-end gap-x-8 gap-y-10 md:grid-cols-2">
      <WateringZones
        id="water"
        aria-label="Watering"
        plan={HOME}
        progress={progress()}
        settings={settings()}
        startsAt={Date.UTC(2026, 6, 24, 2)}
        timeZone="Europe/Kyiv"
        zones={zones()}
        onSettingsChange={(next) => settings.set(next)}
        onStart={water}
        onStop={() => {
          stop();
          progress.set({ ...untrack(progress)!, state: "stopped" });
        }}
        onZonesChange={(next) => {
          progress.set(undefined);
          zones.set(next);
        }}
      />
      <RoverMap
        id="mower"
        aria-label="Mower"
        labels={isWet() ? { chosen: () => "Waits until the grass is dry", start: "Mow later" } : undefined}
        plan={HOME}
        robots={[mower()]}
        onDock={() => play.dock()}
        onOrderChange={(_, order) => {
          mower.set({ ...untrack(mower), state: "idle", order, track: undefined, at: undefined, left: play.estimate(order) });
        }}
        onPause={() => play.pause()}
        onStart={() => (untrack(isWet) ? Promise.reject(new Error("wet")) : play.start())}
      />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Garden />
    </div>
  );
}
