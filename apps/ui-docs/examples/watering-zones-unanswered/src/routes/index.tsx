import { signal } from "@rivetjs/reactivity";
import { WateringZones, type WateringZone } from "@rivetjs/ui/watering-zones";

export const head = { title: "WateringZones: No answer" };

// #region demo
/** A controller that is out of reach. */
const ask = () => new Promise((_, fail) => setTimeout(() => fail(new Error("Offline")), 1200));

export function Garden() {
  const zones = signal<readonly WateringZone[]>([
    { id: "lawn", name: "Lawn", minutes: 15 },
    { id: "beds", name: "Beds", minutes: 20 },
  ]);
  return (
    <WateringZones
      class="max-w-sm"
      aria-label="Watering"
      settings={{ gap: 2, season: 1 }}
      startsAt={Date.UTC(2026, 6, 24, 2)}
      timeZone="Europe/Kyiv"
      zones={zones()}
      onStart={ask}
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
