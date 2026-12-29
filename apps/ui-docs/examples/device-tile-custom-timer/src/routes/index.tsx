import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { DeviceTile, useDeviceTile } from "@rivetjs/ui/device-tile";
import { Heater } from "lucide";

export const head = { title: "DeviceTile: Custom timer" };

// #region demo
const hours = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${minutes / 60} h`);
const cost = (minutes: number) => `€${((minutes / 60) * 0.42).toFixed(2)}`;

function Done() {
  const tile = useDeviceTile();
  return (
    <Button id="done" onPress={tile.close}>
      Done
    </Button>
  );
}

export function Heating() {
  const minutes = signal<number | null>(null);
  return (
    <DeviceTile.Group aria-label="Bathroom" class="max-w-sm">
      <DeviceTile id="heater" name="Heater" icon={<Icon icon={Heater} />} value status="1.5 kW" detail="€0.84 today" defaultOpen isTimed={minutes() !== null}>
        <DeviceTile.Timer
          class="mt-auto"
          label={minutes() === null ? "Switch off after" : `Switches off in ${hours(minutes()!)}`}
          options={[30, 60, 120]}
          optionText={hours}
          value={minutes()}
          onChange={(next) => minutes.set(next)}
        >
          {(option) => (
            <DeviceTile.TimerOption class="h-16" minutes={option()}>
              {(time) => (
                <span class="flex flex-col">
                  {time.text()}
                  <small class="opacity-70">{cost(time.minutes())}</small>
                </span>
              )}
            </DeviceTile.TimerOption>
          )}
        </DeviceTile.Timer>
        <Done />
      </DeviceTile>
    </DeviceTile.Group>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Heating />
    </div>
  );
}
