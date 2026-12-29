import { RadialDial } from "@rivetjs/ui/radial-dial";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "RadialDial: Disabled" };

// #region demo
export function Washing() {
  const isRunning = signal(true);
  return (
    <div class="flex flex-col items-center gap-4">
      <RadialDial aria-label="Washing temperature" min={20} max={90} step={5} labelEvery={4} defaultValue={40} unit="°C" isDisabled={isRunning()} />
      <Button id="pause" size="sm" variant="secondary" onPress={() => isRunning.set(!isRunning())}>
        {isRunning() ? "Pause" : "Go on"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Washing />
    </div>
  );
}
