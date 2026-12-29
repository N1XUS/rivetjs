import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { EnergyFlow } from "@rivetjs/ui/energy-flow";

import { DAY, HOUR, NOW, START } from "../day.ts";

export const head = { title: "EnergyFlow: Controlled" };

// #region demo
export function Planner() {
  const at = signal<number | null>(null);
  const hour = () => Math.floor(((at() ?? NOW) - START) / HOUR);
  /** Power is cheap at night. */
  const price = () => (hour() < 7 || hour() > 22 ? 2.16 : 4.32);
  const name = () => (at() === null ? "Now" : `${hour() % 12 || 12} ${hour() < 12 ? "AM" : "PM"}`);
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <EnergyFlow id="energy" at={at()} moments={DAY} now={NOW} timeZone="Europe/Kyiv" onScrub={(next) => at.set(next)} />
      <p id="price" class="text-sm tabular-nums text-muted">
        {name()}: ₴{price().toFixed(2)} for a kilowatt hour
      </p>
      <div class="flex gap-2">
        <Button id="evening" size="sm" variant="secondary" onPress={() => at.set(START + 19 * HOUR)}>
          Dinner time
        </Button>
        <Button id="now" size="sm" variant="secondary" onPress={() => at.set(null)}>
          Now
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Planner />
    </div>
  );
}
