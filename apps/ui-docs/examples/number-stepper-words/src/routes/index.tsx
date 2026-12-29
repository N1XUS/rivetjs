import { Label } from "@rivetjs/ui/label";
import { NumberStepper } from "@rivetjs/ui/number-stepper";

export const head = { title: "NumberStepper: Words for Values" };

// #region demo
export function WordsForValues() {
  return (
    <div class="flex flex-col gap-3">
      <div id="rest">
        <NumberStepper
          class="w-72 flex-row items-center justify-between"
          defaultValue={15}
          formatOptions={{ style: "unit", unit: "second" }}
          maxValue={90}
          minValue={0}
          step={15}
          valueLabel={(value) => (value === 0 ? "No pause" : undefined)}
        >
          <Label>Pause</Label>
          <NumberStepper.Group>
            <NumberStepper.DecrementButton />
            <NumberStepper.Value />
            <NumberStepper.IncrementButton />
          </NumberStepper.Group>
        </NumberStepper>
      </div>
      <div id="rounds">
        <NumberStepper
          class="w-72 flex-row items-center justify-between"
          defaultValue={9}
          maxValue={10}
          minValue={1}
          valueLabel={(value) => (value === 10 ? "Until I stop" : undefined)}
        >
          <Label>Rounds</Label>
          <NumberStepper.Group>
            <NumberStepper.DecrementButton />
            <NumberStepper.Value />
            <NumberStepper.IncrementButton />
          </NumberStepper.Group>
        </NumberStepper>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <WordsForValues />
    </div>
  );
}
