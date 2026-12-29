import { startWatering } from "@rivetjs/cdk/watering";
import { signal } from "@rivetjs/reactivity";
import { WateringZones, type WateringProgress, type WateringZone } from "@rivetjs/ui/watering-zones";

export const head = { title: "WateringZones: Basic" };

// #region demo
export function Garden() {
  const zones = signal<readonly WateringZone[]>([
    { id: "lawn", name: "Lawn", minutes: 15 },
    { id: "beds", name: "Beds", minutes: 20, portion: 8, soak: 10 },
  ]);
  // From your controller.
  const progress = signal<WateringProgress | undefined>(undefined);
  const settings = { gap: 2, season: 1 };
  return (
    <WateringZones
      id="garden"
      class="max-w-sm"
      aria-label="Watering"
      progress={progress()}
      settings={settings}
      startsAt={Date.UTC(2026, 6, 24, 2)}
      timeZone="Europe/Kyiv"
      zones={zones()}
      onStart={() => progress.set(startWatering({ zones: zones(), settings }))}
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
