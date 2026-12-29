import { EnergyFlow, useEnergyFlow } from "@rivetjs/ui/energy-flow";

import { DAY, NOW } from "../day.ts";

export const head = { title: "EnergyFlow: Custom layout" };

// #region demo
/** Any component inside knows the moment. */
function Numbers() {
  const flow = useEnergyFlow();
  const numbers = () => ({
    "From the sun": flow.moment().sun ?? 0,
    Bought: flow.flows().gridHome,
    Sold: flow.flows().sunGrid,
  });
  return (
    <dl id="numbers" class="my-4 grid grid-cols-3 gap-2 text-sm">
      {(["From the sun", "Bought", "Sold"] as const).map((name) => (
        <div class="rounded-xl bg-default p-3">
          <dt class="text-muted">{name}</dt>
          <dd class="font-medium tabular-nums">{numbers()[name].toFixed(1)} kW</dd>
        </div>
      ))}
    </dl>
  );
}

export function Energy() {
  return (
    <EnergyFlow id="energy" class="max-w-sm" moments={DAY} now={NOW} timeZone="Europe/Kyiv">
      <EnergyFlow.Head />
      <EnergyFlow.Day />
      <EnergyFlow.Hours />
      <Numbers />
      <EnergyFlow.Picture />
    </EnergyFlow>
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
