import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { DeviceTile } from "@rivetjs/ui/device-tile";
import { WashingMachine } from "lucide";

export const head = { title: "DeviceTile: Finished" };

// #region demo
export function Laundry() {
  const progress = signal(0.46);
  const isOn = signal(true);
  const isDone = () => progress() === 1;
  /** Your machine reports how far it is. */
  const report = () => {
    const isAgain = isDone();
    progress.set(isAgain ? 0.02 : 1);
    isOn.set(isAgain);
  };
  return (
    <div class="flex w-44 flex-col gap-3">
      <DeviceTile
        id="washing"
        name="Washing"
        icon={<Icon icon={WashingMachine} />}
        value={isOn()}
        progress={progress()}
        isFinished={isDone()}
        status={isDone() ? "Take it out" : isOn() ? `${Math.ceil((1 - progress()) * 64)} min left` : "Paused"}
        onChange={(next) => isOn.set(next)}
      />
      <Button id="report" variant="secondary" onPress={report}>
        {isDone() ? "Start it again" : "Finish the washing"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Laundry />
    </div>
  );
}
