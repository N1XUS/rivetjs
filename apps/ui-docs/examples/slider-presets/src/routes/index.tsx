import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Slider } from "@rivetjs/ui/slider";

export const head = { title: "Slider: Set from Outside" };

// #region demo
export function SetFromOutside() {
  const light = signal(0.6);
  return (
    <div class="flex w-72 flex-col gap-5">
      <Slider label="Light" formatOptions={{ style: "percent" }} maxValue={1} step={0.01} value={light} />
      <div class="flex gap-2">
        <Button id="evening" size="sm" variant="secondary" onPress={() => light.set(0.25)}>
          Evening
        </Button>
        <Button id="dinner" size="sm" variant="secondary" onPress={() => light.set(0.6)}>
          Dinner
        </Button>
        <Button id="work" size="sm" variant="secondary" onPress={() => light.set(1)}>
          Work
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <SetFromOutside />
    </div>
  );
}
