import type { LightValue } from "@rivetjs/cdk/light-tone";
import { signal } from "@rivetjs/reactivity";
import { LightPad } from "@rivetjs/ui/light-pad";
import { Switch } from "@rivetjs/ui/switch";

export const head = { title: "LightPad: What the Lamp Can Do" };

// #region demo
const wordsOf = ({ tone, brightness = 1 }: LightValue) => (tone.kind === "white" ? `${tone.kelvin} K at ${Math.round(brightness * 100)}%` : "a color");

export function Bulb() {
  const sent = signal("Nothing sent yet");
  const hasPower = signal(true);
  return (
    <div class="flex w-full max-w-sm flex-col gap-6">
      <LightPad
        id="bulb"
        label="Hall"
        defaultValue={{ tone: { kind: "white", kelvin: 3000 }, brightness: 0.6 }}
        modes={["white"]}
        kelvinRange={[2700, 5000]}
        isDisabled={!hasPower()}
        onChangeEnd={(light) => sent.set(`Sent: ${wordsOf(light)}`)}
      />
      <Switch id="wall" isSelected={hasPower()} onChange={(isOn) => hasPower.set(isOn)}>
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          Wall switch
        </Switch.Content>
      </Switch>
      <p id="sent" class="text-sm text-muted">
        {sent()}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bulb />
    </div>
  );
}
