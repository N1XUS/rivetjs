import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { useWateringZone, WateringZones, type WateringZone } from "@rivetjs/ui/watering-zones";
import { Droplet, DropletOff, Flower2, Sprout, Trees } from "lucide";

export const head = { title: "WateringZones: Custom zone" };

// #region demo
const ICONS = { lawn: Sprout, beds: Flower2, hedge: Trees };

/** Off for tonight, and back to what it was. */
function OffButton() {
  const zone = useWateringZone();
  let usual = 15;
  const isOff = () => zone.zone().minutes === 0;
  return (
    <button
      type="button"
      id={`off-${zone.zone().id}`}
      class="ms-1 grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:text-foreground"
      aria-label={`${zone.zone().name} off tonight`}
      aria-pressed={isOff()}
      onClick={() => {
        const { minutes } = zone.zone();
        if (minutes) usual = minutes;
        zone.setMinutes(minutes ? 0 : usual);
      }}
    >
      {isOff() ? <Icon icon={DropletOff} size={18} /> : <Icon icon={Droplet} size={18} />}
    </button>
  );
}

export function Garden() {
  const zones = signal<readonly WateringZone[]>([
    { id: "lawn", name: "Lawn", minutes: 15 },
    { id: "beds", name: "Beds", minutes: 20 },
    { id: "hedge", name: "Hedge", minutes: 10 },
  ]);
  return (
    <WateringZones
      class="max-w-sm"
      aria-label="Watering"
      settings={{ gap: 2, season: 1 }}
      startsAt={Date.UTC(2026, 6, 24, 2)}
      timeZone="Europe/Kyiv"
      zones={zones()}
      onZonesChange={(next) => zones.set(next)}
    >
      <WateringZones.Sentence />
      <WateringZones.Timeline>
        <WateringZones.Zones>
          {(zone) => (
            <WateringZones.Zone zone={zone()} actions={() => <OffButton />}>
              <WateringZones.ZoneName class="flex items-center gap-1.5">
                <Icon icon={ICONS[zone().id as keyof typeof ICONS]} size={16} />
                {zone().name}
              </WateringZones.ZoneName>
              <WateringZones.ZoneLane />
              <WateringZones.ZoneValue />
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
