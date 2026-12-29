import { startWatering } from "@rivetjs/cdk/watering";
import { signal } from "@rivetjs/reactivity";
import { WateringZones, type WateringProgress, type WateringSettings, type WateringZone } from "@rivetjs/ui/watering-zones";

export const head = { title: "WateringZones: Only a timer" };

// #region demo
const ZONES: readonly WateringZone[] = [
  { id: "a", name: "Lawn", minutes: 15 },
  { id: "b", name: "Strawberries", minutes: 20 },
  { id: "c", name: "Hedge", minutes: 0 },
];

export function Garden() {
  const zones = signal(ZONES);
  const settings = signal<WateringSettings>({ gap: 1, season: 1 });
  const progress = signal<WateringProgress | undefined>(undefined);
  return (
    <WateringZones
      id="garden"
      class="max-w-sm"
      aria-label="Watering"
      progress={progress()}
      settings={settings()}
      startsAt={Date.UTC(2026, 6, 24, 9)}
      timeZone="America/New_York"
      zones={zones()}
      onSettingsChange={(next) => settings.set(next)}
      onStart={() => progress.set(startWatering({ zones: zones(), settings: settings() }))}
      onStop={() => progress.set(undefined)}
      onZonesChange={(next) => zones.set(next)}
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
