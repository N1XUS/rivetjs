import { signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Card } from "@rivetjs/ui/card";
import { NumberStepper } from "@rivetjs/ui/number-stepper";
import { RulerSlider } from "@rivetjs/ui/ruler-slider";

export const head = { title: "RulerSlider: Splitting a bill" };

// #region demo
const BILL = 84;

export function SplitBill() {
  const tip = signal(12);
  const people = signal(2);
  const each = (): number => (BILL * (1 + tip() / 100)) / people();
  return (
    <Card id="split" class="w-full max-w-sm gap-6">
      <Card.Header>
        <Card.Title>Dinner at Aster</Card.Title>
        <Card.Description class="tabular-nums">$84.00 without a tip</Card.Description>
      </Card.Header>
      <Card.Content class="gap-6">
        <RulerSlider size="sm" aria-label="Tip" max={30} unit="% tip" value={tip} />
        <div class="flex items-center justify-between gap-4">
          <span id="people-label" class="text-sm">
            People
          </span>
          <NumberStepper aria-labelledby="people-label" value={people} minValue={1} maxValue={12}>
            <NumberStepper.Group>
              <NumberStepper.DecrementButton />
              <NumberStepper.Value />
              <NumberStepper.IncrementButton />
            </NumberStepper.Group>
          </NumberStepper>
        </div>
      </Card.Content>
      <Card.Footer class="items-baseline justify-between">
        <span class="text-sm text-muted">Each pays</span>
        <span id="each" class="text-2xl font-semibold tracking-tight">
          <AnimatedNumber value={each()} style="currency" currency="USD" />
        </span>
      </Card.Footer>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <SplitBill />
    </div>
  );
}
