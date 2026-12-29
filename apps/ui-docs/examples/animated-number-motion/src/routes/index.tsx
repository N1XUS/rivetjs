import { signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "AnimatedNumber: Motion" };

// #region demo
export function Motion() {
  const value = signal(1294);
  const format = { minimumFractionDigits: 2, formatOptions: { useGrouping: false } };
  return (
    <div class="grid justify-items-end gap-3 text-2xl font-semibold">
      <AnimatedNumber id="step" value={value} {...format} prefix="step " suffix=" km" />
      <AnimatedNumber id="wheel" value={value} {...format} motion="turn" prefix="turn " suffix=" km" />
      <AnimatedNumber value={value} {...format} delay={200} stagger={60} prefix="one by one " suffix=" km" />
      <Button id="next" class="mt-3" variant="secondary" onPress={() => value.set(value() === 1294 ? 4871.5 : 1294)}>
        Change
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Motion />
    </div>
  );
}
