import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { RadialDial } from "@rivetjs/ui/radial-dial";
import { Minus, Plus } from "lucide";

export const head = { title: "RadialDial: Colour from the value" };

// #region demo
const MIN = 10;
const MAX = 30;
const colorOf = (degrees: number) => (degrees < 17 ? "var(--accent)" : degrees < 23 ? "var(--success)" : "var(--danger)");
const wordsFor = (degrees: number) =>
  degrees < 14 ? "Frost protection" : degrees < 17 ? "Good for sleeping" : degrees < 23 ? "Comfortable" : "Too warm to sleep";

export function Thermostat() {
  const heat = signal(20.5);
  const step = (by: number) => heat.set(Math.min(MAX, Math.max(MIN, heat() + by)));
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-6">
      <div class="text-center">
        <h2 class="text-xl font-semibold">Bedroom</h2>
        <p id="feel" class="text-sm text-muted">
          {wordsFor(heat())}
        </p>
      </div>
      <RadialDial id="heat" aria-label="Temperature" min={MIN} max={MAX} step={0.5} unit="degrees" color={colorOf} value={heat} />
      <div class="flex gap-3">
        <Button isIconOnly variant="tertiary" size="lg" aria-label="Cooler" isDisabled={heat() === MIN} onPress={() => step(-0.5)}>
          <Icon icon={Minus} size={20} />
        </Button>
        <Button isIconOnly variant="tertiary" size="lg" aria-label="Warmer" isDisabled={heat() === MAX} onPress={() => step(0.5)}>
          <Icon icon={Plus} size={20} />
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Thermostat />
    </div>
  );
}
