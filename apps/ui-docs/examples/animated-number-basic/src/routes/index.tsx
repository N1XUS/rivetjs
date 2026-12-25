import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Button } from "@rivetjs/ui/button";
import { Minus, Plus } from "lucide";

export const head = { title: "AnimatedNumber: Usage" };

// #region demo
function Seats() {
  const seats = signal(98);
  return (
    <div class="flex items-center gap-6">
      <Button isIconOnly variant="secondary" aria-label="Seven seats fewer" onPress={() => seats.set(Math.max(0, seats() - 7))}>
        <Icon icon={Minus} />
      </Button>
      <output class="grid min-w-28 justify-items-center">
        <AnimatedNumber id="seats" class="text-5xl font-semibold" value={seats} />
        <span class="text-sm text-muted">seats left</span>
      </output>
      <Button isIconOnly variant="secondary" aria-label="Seven seats more" onPress={() => seats.set(seats() + 7)}>
        <Icon icon={Plus} />
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Seats />
    </div>
  );
}
