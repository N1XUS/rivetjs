import { signal } from "@rivetjs/reactivity";
import { Switch } from "@rivetjs/ui/switch";
import { WateringZones, type WateringZone } from "@rivetjs/ui/watering-zones";

export const head = { title: "WateringZones: Custom settings" };

// #region demo
export function Garden() {
  const zones = signal<readonly WateringZone[]>([
    { id: "lawn", name: "Lawn", minutes: 15 },
    { id: "beds", name: "Beds", minutes: 20 },
  ]);
  const dry = signal<readonly string[]>([]);
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <WateringZones
        aria-label="Watering"
        settings={{ gap: 2, season: 1 }}
        startsAt={Date.UTC(2026, 6, 24, 2)}
        timeZone="Europe/Kyiv"
        zones={zones()}
        onZonesChange={(next) => zones.set(next)}
      >
        <WateringZones.Stage>
          <WateringZones.Settings>
            {({ defaultChildren, page, zone }) => (
              <>
                {defaultChildren()}
                {page() === "zone" ? (
                  <WateringZones.Setting label="Only when dry">
                    <Switch
                      id={`dry-${zone()!.id}`}
                      class="justify-self-end"
                      aria-label="Only when dry"
                      isSelected={dry().includes(zone()!.name)}
                      onChange={(isOn) => dry.set(isOn ? [...dry(), zone()!.name] : dry().filter((name) => name !== zone()!.name))}
                    />
                  </WateringZones.Setting>
                ) : null}
              </>
            )}
          </WateringZones.Settings>
        </WateringZones.Stage>
        <WateringZones.Sentence />
        <WateringZones.Timeline />
      </WateringZones>
      <p id="dry" class="text-sm text-muted">
        {dry().length ? `Only when dry: ${dry().join(", ")}` : "Press a zone for its settings"}
      </p>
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
