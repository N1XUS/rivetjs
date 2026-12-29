import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { DeviceTile } from "@rivetjs/ui/device-tile";
import { CookingPot, Wind } from "lucide";

export const head = { title: "DeviceTile: Disabled" };

// #region demo
export function Oven() {
  const isLocked = signal(true);
  const isOn = signal(false);
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <DeviceTile.Group aria-label="Kitchen">
        <DeviceTile
          id="oven"
          name="Oven"
          icon={<Icon icon={CookingPot} />}
          value={isOn()}
          status={isOn() ? "180°" : "Off"}
          detail="1.2 kWh today"
          isDisabled={isLocked()}
          onChange={(next) => isOn.set(next)}
        >
          <DeviceTile.History aria-label="Power today" values={[0, 0, 0.3, 0, 0, 1, 0.8, 0]} labels={["0", "12", "Now"]} />
        </DeviceTile>
        <DeviceTile name="Hood" icon={<Icon icon={Wind} />} value status="Low" />
      </DeviceTile.Group>
      <Button id="lock" variant="secondary" onPress={() => isLocked.set(!isLocked())}>
        {isLocked() ? "Unlock the oven" : "Lock the oven"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Oven />
    </div>
  );
}
