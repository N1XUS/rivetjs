import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Chip } from "@rivetjs/ui/chip";
import { DeviceTile } from "@rivetjs/ui/device-tile";
import { Bot } from "lucide";

export const head = { title: "DeviceTile: Custom layout" };

// #region demo
export function Robot() {
  const isCleaning = signal(false);
  return (
    <DeviceTile
      id="robot"
      class="w-52"
      name="Robot"
      value={isCleaning()}
      status={isCleaning() ? "Cleaning" : "Charged"}
      onChange={(next) => isCleaning.set(next)}
    >
      {(tile) => (
        <>
          <DeviceTile.Icon>
            <Icon icon={Bot} />
          </DeviceTile.Icon>
          <DeviceTile.Name class="bottom-19" />
          <DeviceTile.Status class="bottom-14" />
          <DeviceTile.Extra class="end-4 top-4">
            <Chip size="sm" color="warning">
              Bag full
            </Chip>
          </DeviceTile.Extra>
          <DeviceTile.Extra class="inset-x-3 bottom-3">
            <Button id="start" class="w-full" size="sm" variant={tile.value() ? "secondary" : "primary"} onPress={tile.toggle}>
              {tile.value() ? "Stop" : "Start"}
            </Button>
          </DeviceTile.Extra>
        </>
      )}
    </DeviceTile>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Robot />
    </div>
  );
}
