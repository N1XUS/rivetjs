import { Icon } from "@rivetjs/kit/icon";
import { SensorTile, useSensorTile } from "@rivetjs/ui/sensor-tile";
import { BatteryLow } from "lucide";

export const head = { title: "SensorTile: Custom layout" };

// #region demo
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);

/** What it was an hour ago nobody knows. */
function Battery() {
  const tile = useSensorTile();
  return (
    <span id="battery" hidden={tile.isReading()} class="flex items-center gap-1 text-sm text-muted [&[hidden]]:hidden">
      18%
      <Icon icon={BatteryLow} size={18} />
    </span>
  );
}

export function Soil() {
  return (
    <SensorTile
      id="soil"
      class="min-h-30 w-64"
      name="Tomatoes"
      history={[
        { at: NOW - 24 * HOUR, value: 0.62 },
        { at: NOW, value: 0.41 },
      ]}
      now={NOW}
      timeZone="Europe/Kyiv"
      formatOptions={{ style: "percent" }}
      note="Water them tomorrow"
    >
      {() => (
        <>
          <SensorTile.Name class="top-5" />
          <SensorTile.Value class="top-11" />
          <SensorTile.Note class="top-20" />
          <SensorTile.Extra class="end-4 top-5">
            <Battery />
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
      <Soil />
    </div>
  );
}
