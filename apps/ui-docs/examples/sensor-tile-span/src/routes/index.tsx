import { signal } from "@rivetjs/reactivity";
import { SensorTile } from "@rivetjs/ui/sensor-tile";

export const head = { title: "SensorTile: Six hours" };

// #region demo
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);
/** It thaws every two hours. */
const freezer = (at: number) => -18 + 2.6 * Math.max(0, Math.sin((at / HOUR) * Math.PI)) ** 6;

export function Freezer() {
  const ago = signal(0);
  return (
    <div class="flex w-56 flex-col gap-3">
      <SensorTile
        id="freezer"
        name="Freezer"
        history={freezer}
        now={NOW}
        span={6 * HOUR}
        timeZone="Europe/Kyiv"
        range={[-20, -14]}
        formatOptions={{ style: "unit", unit: "celsius", minimumFractionDigits: 1, maximumFractionDigits: 1 }}
        note="Thawed at 2:30 PM"
        onScrub={(at) => ago.set(at === null ? 0 : (NOW - at) / HOUR)}
      />
      <span id="moment" class="px-4 text-muted tabular-nums">
        {ago() ? `${ago().toFixed(1)} hours ago` : "Now"}
      </span>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Freezer />
    </div>
  );
}
