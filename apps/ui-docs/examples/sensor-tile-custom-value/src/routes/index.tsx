import { Icon } from "@rivetjs/kit/icon";
import { SensorTile } from "@rivetjs/ui/sensor-tile";
import { Wind } from "lucide";

export const head = { title: "SensorTile: Custom value" };

// #region demo
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);

export function Air() {
  return (
    <SensorTile
      id="air"
      class="w-56"
      name="Office"
      history={[
        { at: NOW - 24 * HOUR, value: 1420 },
        { at: NOW - 16 * HOUR, value: 560 },
        { at: NOW - 5 * HOUR, value: 1150 },
        { at: NOW, value: 680 },
      ]}
      now={NOW}
      timeZone="Europe/Kyiv"
      limits={[{ value: 1000, side: "above", level: "warning", text: "stuffy" }]}
      formatOptions={{ maximumFractionDigits: 0, useGrouping: false }}
    >
      {(tile) => (
        <>
          <SensorTile.Plot />
          <SensorTile.Hours />
          <SensorTile.Name />
          <SensorTile.Value>
            {(value) => (
              <>
                {value.defaultChildren()}
                <small class="ms-[0.2em] text-[0.55em] font-medium">ppm</small>
              </>
            )}
          </SensorTile.Value>
          <SensorTile.Note />
          <SensorTile.Extra class="end-4 top-4">
            <Icon icon={Wind} class={tile.level() ? "text-warning" : "text-muted"} data-stuffy={tile.level() ? "" : undefined} />
          </SensorTile.Extra>
        </>
      )}
    </SensorTile>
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
