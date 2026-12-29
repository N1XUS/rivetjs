import { computed, signal } from "@rivetjs/reactivity";
import { Description } from "@rivetjs/ui/description";
import { Label } from "@rivetjs/ui/label";
import { NumberField } from "@rivetjs/ui/number-field";

export const head = { title: "NumberField: Hold to Count" };

// #region demo
export function HoldToCount() {
  const budget = signal<number | null>(400);
  const perDay = computed(() => Math.round((budget() ?? 0) / 7));
  return (
    <NumberField name="budget" value={budget} minValue={0} maxValue={5000} class="w-56">
      <Label>Budget for the week, €</Label>
      <NumberField.Group>
        <NumberField.DecrementButton />
        <NumberField.Input />
        <NumberField.IncrementButton />
      </NumberField.Group>
      <Description id="many" data-many={perDay() > 58 ? "true" : undefined}>
        {perDay()} € a day
      </Description>
    </NumberField>
  );
}
// #endregion

export default function Demo() {
  return (
    <div id="budget" class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <HoldToCount />
    </div>
  );
}
