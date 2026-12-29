import { signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "AnimatedNumber: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  const price = signal(48);
  return (
    <div class="grid justify-items-center gap-6">
      <AnimatedNumber
        id="price"
        class="font-serif text-6xl tracking-tight text-accent [&_[data-slot=animated-number-prefix]]:self-start [&_[data-slot=animated-number-prefix]]:text-2xl"
        value={price}
        prefix="€"
      />
      <Button id="raise" variant="secondary" onPress={() => price.set(price() === 48 ? 64 : 48)}>
        {price() === 48 ? "Add the course" : "Leave the course out"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomStyles />
    </div>
  );
}
