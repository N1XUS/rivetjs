import { startWatering } from "@rivetjs/cdk/watering";
import { signal } from "@rivetjs/reactivity";
import { WateringZones, type WateringProgress, type WateringSettings, type WateringZone, type WateringZonesLabels } from "@rivetjs/ui/watering-zones";

export const head = { title: "WateringZones: In your language" };

// #region demo
const ZONES: readonly WateringZone[] = [
  { id: "a", name: "Газон", minutes: 15 },
  { id: "b", name: "Полуниця", minutes: 20 },
  { id: "c", name: "Туї", minutes: 0 },
];
const LABELS: Partial<WateringZonesLabels> = {
  off: "Вимк.",
  season: "Сезон",
  gap: "Між зонами",
  noGap: "Без паузи",
  portion: "За раз",
  allAtOnce: "Все одразу",
  soak: "Потім вбирає",
  start: "Полити зараз",
  allOff: "Усі зони вимкнені",
  settings: "Сезон і паузи",
  minutes: (zone) => `${zone}, хвилини`,
  tonight: (from, to) => `Від ${from} до ${to}`,
  zone: (name, minutes) => `${name}: ${minutes}`,
  zoneOff: (name) => `${name}: без поливу`,
};

export function Garden() {
  const zones = signal(ZONES);
  const settings = signal<WateringSettings>({ gap: 1, season: 1 });
  const progress = signal<WateringProgress | undefined>(undefined);
  return (
    <WateringZones
      id="garden"
      class="max-w-sm"
      aria-label="Полив"
      labels={LABELS}
      locale="uk-UA"
      progress={progress()}
      settings={settings()}
      startsAt={Date.UTC(2026, 6, 24, 2)}
      timeZone="Europe/Kyiv"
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
