import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Button } from "@rivetjs/ui/button";
import { DeviceTile } from "@rivetjs/ui/device-tile";
import { Flame } from "lucide";

export const head = { title: "DeviceTile: Custom status" };

// #region demo
export function Boiler() {
  const heat = signal(48);
  const isOn = signal(true);
  return (
    <DeviceTile.Group aria-label="Heating" class="max-w-sm">
      <DeviceTile id="boiler" name="Boiler" icon={<Icon icon={Flame} />} value={isOn()} onChange={(next) => isOn.set(next)}>
        {() => (
          <>
            <DeviceTile.OpenButton />
            <DeviceTile.Icon />
            <DeviceTile.Name />
            <DeviceTile.Status>
              <AnimatedNumber value={heat()} />
              <span class="ms-[0.2em] text-muted">°C</span>
            </DeviceTile.Status>
            <DeviceTile.Switch>
              <Icon icon={Flame} />
            </DeviceTile.Switch>
            <DeviceTile.CloseButton />
            <DeviceTile.Panel>
              <DeviceTile.Detail>Enough for two showers</DeviceTile.Detail>
              <Button id="hotter" variant="secondary" onPress={() => heat.set(Math.min(70, heat() + 5))}>
                5° warmer
              </Button>
            </DeviceTile.Panel>
          </>
        )}
      </DeviceTile>
      <Button id="warmer" class="self-end" variant="secondary" onPress={() => heat.set(heat() === 48 ? 60 : 48)}>
        {heat() === 48 ? "Heat to 60°" : "Back to 48°"}
      </Button>
    </DeviceTile.Group>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Boiler />
    </div>
  );
}
