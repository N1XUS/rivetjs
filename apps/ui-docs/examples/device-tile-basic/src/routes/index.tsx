import { createDevice } from "@rivetjs/cdk/device";
import { Icon } from "@rivetjs/kit/icon";
import { DeviceTile } from "@rivetjs/ui/device-tile";
import { Heater, LampCeiling } from "lucide";

export const head = { title: "DeviceTile: Usage" };

// #region demo
export function Plugs() {
  // Your request goes here. `createDevice` keeps what is true, what was asked and what got no answer.
  const lamp = createDevice({ value: true, send: () => new Promise((resolve) => setTimeout(resolve, 400)) });
  const heater = createDevice({ value: false, send: () => new Promise((resolve) => setTimeout(resolve, 900)) });
  return (
    <DeviceTile.Group aria-label="Plugs" class="max-w-sm">
      <DeviceTile id="lamp" name="Lamp" icon={<Icon icon={LampCeiling} />} {...lamp.state()} onChange={(next) => void lamp.ask(next)} />
      <DeviceTile
        id="heater"
        name="Heater"
        icon={<Icon icon={Heater} />}
        value={heater.value()}
        asked={heater.asked()}
        isUnanswered={heater.isUnanswered()}
        status={heater.value() ? "1.5 kW" : "Off"}
        onChange={(next) => void heater.ask(next)}
      />
    </DeviceTile.Group>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Plugs />
    </div>
  );
}
