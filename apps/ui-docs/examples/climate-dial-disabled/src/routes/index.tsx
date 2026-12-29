import { ClimateDial } from "@rivetjs/ui/climate-dial";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "ClimateDial: Disabled" };

// #region demo
export function Bathroom() {
  const isOpen = signal(true);
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-4">
      <ClimateDial id="climate" label="Bathroom temperature" isDisabled={isOpen()} room={21} />
      <Button id="window" size="sm" variant="secondary" onPress={() => isOpen.set(!isOpen())}>
        {isOpen() ? "Shut the window" : "Open the window"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bathroom />
    </div>
  );
}
