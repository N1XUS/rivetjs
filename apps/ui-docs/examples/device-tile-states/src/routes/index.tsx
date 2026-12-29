import { Icon } from "@rivetjs/kit/icon";
import { DeviceTile } from "@rivetjs/ui/device-tile";
import { Fan, Lamp, WashingMachine } from "lucide";

export const head = { title: "DeviceTile: States" };

// #region demo
export function States() {
  return (
    <DeviceTile.Group aria-label="Devices" class="max-w-sm">
      <DeviceTile name="Bedside" icon={<Icon icon={Lamp} />} value={false} />
      <DeviceTile name="Desk" icon={<Icon icon={Lamp} />} value status="8 W" />
      <DeviceTile name="Fan" icon={<Icon icon={Fan} />} value={false} asked />
      <DeviceTile name="Air cleaner" icon={<Icon icon={Fan} />} value={false} isUnanswered />
      <DeviceTile name="Washer" icon={<Icon icon={WashingMachine} />} value progress={0.4} status="38 min left" />
      <DeviceTile name="Dryer" icon={<Icon icon={WashingMachine} />} value={false} progress={1} isFinished status="Take it out" />
    </DeviceTile.Group>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <States />
    </div>
  );
}
