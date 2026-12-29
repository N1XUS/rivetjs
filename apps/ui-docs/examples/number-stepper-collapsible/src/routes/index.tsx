import { computed, signal, type Signal } from "@rivetjs/reactivity";
import { NumberStepper } from "@rivetjs/ui/number-stepper";

export const head = { title: "NumberStepper: Out of the Plus Button" };

// #region demo
const euros = (value: number) => `€${value.toFixed(2)}`;

function Dish(props: { id: string; name: string; price: number; count: Signal<number | null> }) {
  return (
    <li id={props.id} class="flex h-14 items-center justify-between">
      <div>
        <div class="font-medium">{props.name}</div>
        <div class="text-muted">{euros(props.price)}</div>
      </div>
      <NumberStepper aria-label={props.name} isCollapsible maxValue={20} value={props.count} />
    </li>
  );
}

export function OutOfThePlusButton() {
  const croissants = signal<number | null>(2);
  const tea = signal<number | null>(0);
  const total = computed(() => (croissants() ?? 0) * 5.1 + (tea() ?? 0) * 3.9);
  return (
    <div class="w-72 text-sm tabular-nums">
      <ul>
        <Dish id="croissants" name="Croissant with almonds" price={5.1} count={croissants} />
        <Dish id="tea" name="Mint tea" price={3.9} count={tea} />
      </ul>
      <div class="mt-3 flex justify-between font-medium tabular-nums">
        <span>Together</span>
        <span id="total">{euros(total())}</span>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <OutOfThePlusButton />
    </div>
  );
}
