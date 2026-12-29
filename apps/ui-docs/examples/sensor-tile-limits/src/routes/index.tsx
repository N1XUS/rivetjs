import { SensorTile, type SensorLimit, type SensorPoint } from "@rivetjs/ui/sensor-tile";

export const head = { title: "SensorTile: Limits" };

// #region demo
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);
const LIMITS: SensorLimit[] = [
  { value: 35, side: "below", level: "danger", text: "much too dry" },
  { value: 40, side: "below", level: "warning", text: "dry" },
  { value: 60, side: "above", level: "warning", text: "humid" },
  { value: 75, side: "above", level: "danger", text: "mold grows" },
];
const percent = (value: number | boolean) => `${Math.round(Number(value))}%`;
/** From a day ago to now. */
const line = (...values: number[]): SensorPoint[] => values.map((value, i) => ({ at: NOW - (24 - (i * 24) / (values.length - 1)) * HOUR, value }));

export function Humidity() {
  return (
    <SensorTile.Group aria-label="Humidity" class="max-w-sm" now={NOW} timeZone="Europe/Kyiv">
      <SensorTile name="Bedroom" history={line(48, 50, 55, 47, 49)} comfort={[40, 60]} limits={LIMITS} valueText={percent} range={[25, 85]} />
      <SensorTile id="cellar" name="Cellar" history={line(55, 58, 57, 63, 66)} comfort={[40, 60]} limits={LIMITS} valueText={percent} range={[25, 85]} />
      <SensorTile id="nursery" name="Nursery" history={line(46, 44, 39, 36, 31)} comfort={[40, 60]} limits={LIMITS} valueText={percent} range={[25, 85]} />
      <SensorTile
        id="attic"
        name="Attic"
        history={[...line(52, 54, 53).map(({ at, value }) => ({ at: at - 8 * HOUR, value })), { at: NOW - 8 * HOUR, value: null }]}
        comfort={[40, 60]}
        limits={LIMITS}
        valueText={percent}
        range={[25, 85]}
      />
    </SensorTile.Group>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Humidity />
    </div>
  );
}
