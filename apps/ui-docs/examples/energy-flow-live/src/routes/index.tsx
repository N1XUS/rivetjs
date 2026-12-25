import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { EnergyFlow, type EnergyMoment } from "@rivetjs/ui/energy-flow";

import { DAY, NOW, ZONE } from "../day.ts";

export const head = { title: "EnergyFlow: Live" };

// #region demo
/** The last value counts until the next one. */
const measured = (home: number): EnergyMoment[] => {
  const before = DAY.filter(({ at }) => at < NOW);
  const after = DAY.filter(({ at }) => at > NOW);
  const last = before.at(-1)!;
  return [...before, { ...last, at: NOW, home, battery: Math.max(-3, Math.min(2.8, last.sun! - home)) }, ...after];
};

export function Energy() {
  const isCooking = signal(false);
  const moments = signal(measured(0.6));
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <EnergyFlow id="energy" moments={moments()} now={NOW} timeZone={ZONE} />
      <Button
        id="oven"
        class="self-start"
        variant="secondary"
        onPress={() => {
          isCooking.set(!isCooking());
          moments.set(measured(isCooking() ? 4.2 : 0.6));
        }}
      >
        {isCooking() ? "Oven off" : "Oven on"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Energy />
    </div>
  );
}
