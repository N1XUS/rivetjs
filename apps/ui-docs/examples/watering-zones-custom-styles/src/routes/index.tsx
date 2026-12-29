import { signal } from "@rivetjs/reactivity";
import { WateringZones, type WateringZone } from "@rivetjs/ui/watering-zones";

export const head = { title: "WateringZones: Custom styles" };

// #region demo
export function Garden() {
  const zones = signal<readonly WateringZone[]>([
    { id: "lawn", name: "Lawn", minutes: 15 },
    { id: "beds", name: "Beds", minutes: 20, portion: 8, soak: 10 },
    { id: "hedge", name: "Hedge", minutes: 6 },
  ]);
  return (
    <WateringZones
      class="max-w-sm rounded-3xl bg-surface p-5 [--watering-zones-lane:48px] [--watering-zones-water:var(--success)]"
      aria-label="Watering"
      settings={{ gap: 2, season: 1 }}
      startsAt={Date.UTC(2026, 6, 24, 2)}
      timeZone="Europe/Kyiv"
      zones={zones()}
      onZonesChange={(next) => zones.set(next)}
    >
      <WateringZones.Sentence class="font-serif text-xl" />
      <WateringZones.Timeline>
        <WateringZones.Zones>
          {(zone) => (
            <WateringZones.Zone zone={zone()}>
              <WateringZones.ZoneName class="font-semibold" />
              <WateringZones.ZoneLane />
              <WateringZones.ZoneValue class="font-serif text-lg" />
            </WateringZones.Zone>
          )}
        </WateringZones.Zones>
        <WateringZones.Axis />
      </WateringZones.Timeline>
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
