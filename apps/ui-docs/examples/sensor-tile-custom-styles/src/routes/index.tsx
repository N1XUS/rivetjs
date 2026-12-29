import { SensorTile } from "@rivetjs/ui/sensor-tile";

export const head = { title: "SensorTile: Custom styles" };

// #region demo
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);

export function Wine() {
  return (
    <SensorTile
      id="wine"
      class="w-56 rounded-md text-[#f6e9e4] [--sensor-tile-band:#ffffff14] [--sensor-tile-line:#e7a08f] [--sensor-tile-quiet:#d9b3aa] [--sensor-tile-surface:#4a1521]"
      name="Wine cellar"
      history={[
        { at: NOW - 24 * HOUR, value: 12.4 },
        { at: NOW - 10 * HOUR, value: 13.6 },
        { at: NOW, value: 12.8 },
      ]}
      now={NOW}
      timeZone="Europe/Kyiv"
      comfort={[12, 14]}
      range={[10, 16]}
      valueText={(value) => `${Number(value).toFixed(1)}°`}
      note="As it should be"
    >
      {() => (
        <>
          <SensorTile.Plot />
          <SensorTile.Hours class="text-[#d9b3aa]" />
          <SensorTile.Name />
          <SensorTile.Value class="font-serif font-normal" />
          <SensorTile.Note class="italic" />
        </>
      )}
    </SensorTile>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Wine />
    </div>
  );
}
