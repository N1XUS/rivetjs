import { createDevice } from "@rivetjs/cdk/device";
import type { LightValue } from "@rivetjs/cdk/light-tone";
import { signal } from "@rivetjs/reactivity";
import { LightPad } from "@rivetjs/ui/light-pad";
import { Switch } from "@rivetjs/ui/switch";

export const head = { title: "LightPad: A lamp that is slow" };

// #region demo
export function SlowLamp() {
  const hasPower = signal(true);
  const lamp = createDevice<LightValue>({
    value: { tone: { kind: "white", kelvin: 2700 }, brightness: 0.6 },
    // Your request goes here. This lamp thinks for 0.7 seconds, or never answers.
    send: () => new Promise((resolve, reject) => setTimeout(() => (hasPower() ? resolve() : reject(new Error("No power"))), 700)),
  });
  return (
    <div class="flex w-full max-w-sm flex-col gap-6">
      <LightPad
        id="lamp"
        label="Reading lamp"
        value={lamp.value}
        asked={lamp.asked}
        isUnanswered={lamp.isUnanswered}
        onChange={(light) => void lamp.ask(light)}
        onRetry={() => void lamp.retry()}
      />
      <Switch id="plug" isSelected={hasPower()} onChange={(isOn) => hasPower.set(isOn)}>
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          The lamp has power
        </Switch.Content>
      </Switch>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <SlowLamp />
    </div>
  );
}
