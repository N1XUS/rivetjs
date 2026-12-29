import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { WateringZones, type WateringSettings, type WateringZone } from "@rivetjs/ui/watering-zones";

export const head = { title: "WateringZones: Controlled" };

// #region demo
export function Garden() {
  const zones = signal<readonly WateringZone[]>([
    { id: "lawn", name: "Lawn", minutes: 12 },
    { id: "beds", name: "Beds", minutes: 20 },
  ]);
  const settings = signal<WateringSettings>({ gap: 2, season: 1 });
  const saved = signal("Not changed");
  const saveSettings = (next: WateringSettings) => saved.set(`Saved: season ${Math.round(next.season * 100)}%`);
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <WateringZones
        aria-label="Watering"
        limits={{ season: [0.5, 1.5], gap: [0, 10] }}
        maxMinutes={40}
        settings={settings()}
        startsAt={Date.UTC(2026, 6, 24, 2)}
        timeZone="Europe/Kyiv"
        zones={zones()}
        onSettingsChange={(next) => settings.set(next)}
        onSettingsChangeEnd={saveSettings}
        onZonesChange={(next) => zones.set(next)}
        onZonesChangeEnd={(next) => saved.set(`Saved: ${next.map((zone) => `${zone.name} ${zone.minutes} min`).join(", ")}`)}
      />
      <Button
        id="dry"
        variant="secondary"
        onPress={() => {
          settings.set({ ...settings(), season: 1.5 });
          saveSettings(settings());
        }}
      >
        Dry week, half as much again
      </Button>
      <p id="saved" class="text-sm text-muted">
        {saved()}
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
