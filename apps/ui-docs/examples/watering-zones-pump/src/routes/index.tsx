import { runWatering } from "@rivetjs/cdk/watering";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { WateringZones, type WateringProgress, type WateringSettings, type WateringZone } from "@rivetjs/ui/watering-zones";

export const head = { title: "WateringZones: A pump that needs rest" };

// #region demo
const ZONES: readonly WateringZone[] = [
  { id: "lawn", name: "Lawn", minutes: 16, pressure: 1.4 },
  { id: "hedge", name: "Hedge", minutes: 12, pressure: 2.4 },
];
const PUMP = { stopAt: 2.2, goAt: 3, rest: 5 };

export function Pump() {
  const zones = signal(ZONES);
  const settings = signal<WateringSettings>({ gap: 0, season: 1, pump: PUMP });
  const progress = signal<WateringProgress | undefined>(undefined);

  // Your controller reports `progress`. This one is played: a second is two minutes.
  let timer: ReturnType<typeof setInterval> | undefined;
  onCleanup(() => clearInterval(timer));
  const run = () => {
    clearInterval(timer);
    timer = setInterval(() => {
      const next = untrack(() => runWatering({ zones: zones(), settings: settings(), progress: progress() }, 0.5));
      progress.set(next);
      if (/done|failed/.test(next.state)) clearInterval(timer);
    }, 250);
  };
  /** What a controller with a dry well reports: the pressure rises too slowly. */
  const runDry = () => {
    clearInterval(timer);
    const dry = { gap: 0, season: 1, pump: { ...PUMP, rises: 40 } };
    progress.set(runWatering({ zones: zones(), settings: dry }, 60));
  };
  return (
    <div class="flex w-full max-w-md flex-col gap-3">
      <WateringZones
        id="garden"
        aria-label="Watering"
        progress={progress()}
        settings={settings()}
        startsAt={Date.UTC(2026, 6, 24, 19)}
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
          progress.set(undefined);
          zones.set(next);
        }}
      />
      <Button id="dry" class="self-start" size="sm" variant="secondary" onPress={runDry}>
        Dry well
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Pump />
    </div>
  );
}
