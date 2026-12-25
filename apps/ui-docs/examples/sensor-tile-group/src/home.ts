import type { SensorEvent, SensorPoint } from "@rivetjs/ui/sensor-tile";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** 15:10 in Kyiv, on a day in December. */
export const NOW = Date.UTC(2026, 11, 24, 13, 10);
export const ZONE = "Europe/Kyiv";
/** So many hours ago. */
const ago = (hours: number) => NOW - hours * HOUR;

/** What a thermometer sends: a value whenever it changed. */
export const BEDROOM: SensorPoint[] = [
  [25, 21.2],
  [22, 21.4],
  [17.6, 21.7],
  [15, 20.1],
  [12, 18.6],
  [9, 18],
  [7.6, 20.6],
  [5, 20.3],
  [2, 21.3],
  [0, 21.2],
].map(([hours, value]) => ({ at: ago(hours!), value: value! }));

/** A shower: up in minutes, down over an hour or two. */
const shower = (at: number, start: number, height: number, hours: number) => {
  const since = (at - start) / HOUR;
  if (since < -0.5) return 0;
  return since < 0 ? height * (1 + since * 2) ** 2 * (1 - since * 4) : height * Math.exp(-since / hours);
};
/** Or a function, when the values come from somewhere else. */
export const bathroom = (at: number) => 51 + 1.5 * Math.sin(at / (3.8 * HOUR)) + shower(at, ago(7.8), 33, 0.75) + shower(at, ago(17.9), 21, 0.9);

export const DOOR: SensorEvent[] = [
  { from: ago(21.6), to: ago(21.45) },
  { from: ago(20.9), to: ago(20.3) },
  { from: ago(19.6), to: ago(19.5) },
  { from: ago(7.1), to: ago(6.95) },
  { from: ago(6.6), to: ago(6.5) },
  { from: ago(2.3), to: ago(1.85) },
  { from: ago(0.82), to: ago(0.72) },
];
