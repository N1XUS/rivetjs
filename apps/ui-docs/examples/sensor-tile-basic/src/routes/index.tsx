import { SensorTile, type SensorPoint } from "@rivetjs/ui/sensor-tile";

export const head = { title: "SensorTile: Usage" };

// #region demo
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);
/** Hours ago, and the value from then on. `null`: the sensor was silent. */
const CO2: SensorPoint[] = [
  [24, 620],
  [19, 940],
  [17, 780],
  [15, 910],
  [8, 1420],
  [7, 640],
  [4.5, null],
  [3, 560],
  [1, 700],
  [0, 680],
].map(([hours, value]) => ({ at: NOW - hours! * HOUR, value: value! }));

export function Air() {
  return (
    <SensorTile
      id="air"
      class="w-56"
      name="CO₂, bedroom"
      history={CO2}
      now={NOW}
      timeZone="Europe/Kyiv"
      comfort={[420, 900]}
      limits={[
        { value: 1000, side: "above", level: "warning", text: "stuffy" },
        { value: 1400, side: "above", level: "danger", text: "open a window" },
      ]}
      valueText={(value) => `${Math.round(Number(value) / 10) * 10} ppm`}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Air />
    </div>
  );
}
