import { startWatering } from "@rivetjs/cdk/watering";
import { signal } from "@rivetjs/reactivity";
import { useWateringZones, WateringZones, type WateringProgress, type WateringSettings, type WateringZone } from "@rivetjs/ui/watering-zones";

export const head = { title: "WateringZones: Custom layout" };

// #region demo
/** Knows the evening without being told. */
function Total() {
  const watering = useWateringZones();
  const water = () => watering.plan().needs;
  return (
    <span id="total" class="text-sm text-muted tabular-nums">
      {watering.formatMinutes(Object.values(water()).reduce((sum, minutes) => sum + minutes, 0))} of water
    </span>
  );
}

export function Garden() {
  const zones = signal<readonly WateringZone[]>([
    { id: "lawn", name: "Lawn", minutes: 15 },
    { id: "beds", name: "Beds", minutes: 20 },
  ]);
  const settings = signal<WateringSettings>({ gap: 2, season: 1 });
  const progress = signal<WateringProgress | undefined>(undefined);
  return (
    <WateringZones
      id="garden"
      class="max-w-sm"
      aria-label="Watering"
      progress={progress()}
      settings={settings()}
      startsAt={Date.UTC(2026, 6, 24, 2)}
      timeZone="Europe/Kyiv"
      zones={zones()}
      onSettingsChange={(next) => settings.set(next)}
      onStart={() => progress.set(startWatering({ zones: zones(), settings: settings() }))}
      onStop={() => progress.set(undefined)}
      onZonesChange={(next) => zones.set(next)}
    >
      <WateringZones.Actions>
        <WateringZones.StartButton>{(state) => <>{state.isRunning() ? "Turn off the water" : "Water the garden"}</>}</WateringZones.StartButton>
        <WateringZones.SettingsButton />
      </WateringZones.Actions>
      <WateringZones.Timeline />
      <div class="flex items-baseline justify-between gap-4">
        <WateringZones.Sentence />
        <Total />
      </div>
      <WateringZones.Stage>
        <WateringZones.Settings />
      </WateringZones.Stage>
    </WateringZones>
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
