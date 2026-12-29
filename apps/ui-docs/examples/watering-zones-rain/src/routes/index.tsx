import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { startWatering } from "@rivetjs/cdk/watering";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { WateringZones, type WateringProgress, type WateringZone } from "@rivetjs/ui/watering-zones";

export const head = { title: "WateringZones: Rain comes" };

// #region demo
const HOUSE: HomePlanShape = {
  rooms: [{ id: "cabin", name: "Cabin", box: [0, 0, 180, 120] }],
  walls: [
    [0, 0, 180, 0],
    [0, 120, 180, 120],
    [0, 0, 0, 120],
    [180, 0, 180, 120],
  ],
  lamps: [],
  garden: {
    lot: [-140, -60, 220, 220],
    zones: [
      { id: "lawn", name: "Lawn", box: [-128, 136, 208, 208] },
      { id: "berries", name: "Berries", box: [-128, -48, -16, 124], kind: "bed" },
    ],
    trees: [{ at: [180, 170], size: 24 }],
  },
};
const ZONES: readonly WateringZone[] = [
  { id: "lawn", name: "Lawn", minutes: 15 },
  { id: "berries", name: "Berries", minutes: 20, portion: 8 },
];

export function Garden() {
  const isRain = signal(false);
  const progress = signal<WateringProgress | undefined>(undefined);
  const settings = { gap: 2, season: 0.8 };
  const zones = signal(ZONES);
  return (
    <div class="flex w-full max-w-md flex-col gap-3">
      <WateringZones
        id="garden"
        aria-label="Watering"
        plan={HOUSE}
        progress={progress()}
        settings={settings}
        skip={isRain() ? { text: "8 mm of rain by noon, nothing to water", isRain: true } : undefined}
        startsAt={Date.UTC(2026, 6, 24, 3)}
        timeZone="Europe/Kyiv"
        zones={zones()}
        onStart={() => progress.set(startWatering({ zones: zones(), settings }))}
        onStop={() => progress.set(undefined)}
        onWaterAnyway={() => {
          isRain.set(false);
        }}
        onZonesChange={(next) => zones.set(next)}
      />
      <Button
        id="rain"
        class="self-start"
        size="sm"
        variant="secondary"
        onPress={() => {
          progress.set(undefined);
          isRain.set(true);
        }}
      >
        Rain is coming
      </Button>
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
