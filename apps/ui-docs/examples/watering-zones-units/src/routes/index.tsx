import { signal } from "@rivetjs/reactivity";
import { WateringZones, type WateringSettings, type WateringZone } from "@rivetjs/ui/watering-zones";

export const head = { title: "WateringZones: Other units" };

// #region demo
export function Garden() {
  const zones = signal<readonly WateringZone[]>([
    { id: "lawn", name: "Lawn", minutes: 16, pressure: 1.4, flow: 9 },
    { id: "hedge", name: "Hedge", minutes: 12, pressure: 2.4, flow: 4 },
  ]);
  const settings = signal<WateringSettings>({ gap: 0, season: 1, pump: { stopAt: 2.2, goAt: 3, rest: 5 } });
  return (
    <WateringZones
      class="max-w-sm"
      aria-label="Watering"
      formatPressure={(bar, part) => `${Math.round(bar * 14.5)}${part === "full" ? " psi" : ""}`}
      formatVolume={(litres) => `${Math.round(litres / 3.785)} gal`}
      settings={settings()}
      startsAt={Date.UTC(2026, 6, 24, 9)}
      timeZone="America/New_York"
      zones={zones()}
      onSettingsChange={(next) => settings.set(next)}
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
