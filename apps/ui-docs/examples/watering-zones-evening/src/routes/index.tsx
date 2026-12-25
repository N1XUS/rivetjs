import { runWatering } from "@rivetjs/cdk/watering";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { WateringZones, type WateringProgress, type WateringSettings, type WateringZone } from "@rivetjs/ui/watering-zones";

import { HOME } from "../home.ts";

export const head = { title: "WateringZones: An evening" };

// #region demo
/** `pressure`: what the pump settles at while the zone runs. */
const ZONES: readonly WateringZone[] = [
  { id: "back", name: "Back lawn", minutes: 12, pressure: 1.9, flow: 5.6 },
  { id: "beds", name: "Beds", minutes: 6, pressure: 2.7, flow: 5.6 },
  { id: "orchard", name: "Orchard", minutes: 14, portion: 5, soak: 10, pressure: 1.2, flow: 5.6 },
  { id: "front", name: "Front lawn", minutes: 10, pressure: 1.9, flow: 5.6 },
];

export function Garden() {
  const zones = signal(ZONES);
  const settings = signal<WateringSettings>({ gap: 1, season: 1, pump: { stopAt: 2.2, goAt: 3, rest: 5 } });
  const progress = signal<WateringProgress | undefined>(undefined);

  // Your controller reports `progress`. This one is played: a second is a minute.
  let timer: ReturnType<typeof setInterval> | undefined;
  const run = () => {
    clearInterval(timer);
    timer = setInterval(() => {
      progress.set(untrack(() => runWatering({ zones: zones(), settings: settings(), progress: progress() }, 0.25)));
      if (/done|failed/.test(untrack(progress)!.state)) clearInterval(timer);
    }, 250);
  };
  onCleanup(() => clearInterval(timer));

  return (
    <WateringZones
      id="garden"
      class="max-w-md"
      aria-label="Watering"
      plan={HOME}
      progress={progress()}
      settings={settings()}
      startsAt={Date.UTC(2026, 6, 24, 2)}
      timeZone="Europe/Kyiv"
      zones={zones()}
      onSettingsChange={(next) => settings.set(next)}
      onStart={() => {
        if (untrack(progress)?.state !== "stopped") progress.set(undefined);
        run();
      }}
      onStop={() => {
        clearInterval(timer);
        progress.set({ ...untrack(progress)!, state: "stopped" });
      }}
      onZonesChange={(next) => {
        // A change after a stop is a new evening.
        progress.set(undefined);
        zones.set(next);
      }}
    />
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
