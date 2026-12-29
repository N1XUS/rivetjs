import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { BlindControl } from "@rivetjs/ui/blind-control";

export const head = { title: "BlindControl: Disabled" };

// #region demo
export function Terrace() {
  const isWindy = signal(true);
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-4">
      <BlindControl id="blind" label="Terrace blind" isDisabled={isWindy()} />
      <Button id="calm" size="sm" variant="secondary" onPress={() => isWindy.set(!isWindy())}>
        {isWindy() ? "The wind drops" : "The wind comes up"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Terrace />
    </div>
  );
}
